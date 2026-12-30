use crate::models::{AppSettings, Book, Bookmark, ImportResult, LibraryPayload, Note};
use crate::storage::{
    clean_title_from_filename, hash_bytes_sha256, hash_file_sha256, record_daily_activity, AppState,
};
use chrono::Utc;
use std::fs;
use std::path::Path;
use tauri::ipc::Response;
use tauri::State;
use uuid::Uuid;

#[tauri::command]
pub fn get_library(state: State<AppState>) -> Result<LibraryPayload, String> {
    let store = state.store.lock().map_err(|_| "State lock poisoned")?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn take_launch_file(state: State<AppState>) -> Result<Option<String>, String> {
    let mut guard = state.launch_file.lock().map_err(|_| "State lock poisoned")?;
    Ok(guard.take())
}

#[tauri::command]
pub fn import_pdf_from_path(
    path: String,
    state: State<AppState>,
) -> Result<ImportResult, String> {
    let src_path = Path::new(&path);
    if !src_path.exists() {
        return Err("That PDF file could not be found.".to_string());
    }

    let ext = src_path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    if ext != "pdf" {
        return Err("Please select a valid .pdf book file.".to_string());
    }

    let hash = hash_file_sha256(src_path)?;
    let now = Utc::now().to_rfc3339();

    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;

    // Smart duplicate detection: if she re-uploads a book she already started,
    // immediately restore her saved page, scroll position, bookmarks & notes!
    if let Some(existing) = store.books.iter_mut().find(|b| b.hash == hash) {
        // Ensure stored copy still exists; if missing, refresh it from src_path
        if !Path::new(&existing.stored_path).exists() {
            let _ = fs::copy(src_path, &existing.stored_path);
        }
        existing.last_read_at = Some(now);
        let cloned = existing.clone();
        state.save_store(&store)?;
        return Ok(ImportResult {
            book: cloned,
            already_existed: true,
        });
    }

    let id = Uuid::new_v4().to_string();
    let file_name = src_path
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("book.pdf")
        .to_string();
    let title = clean_title_from_filename(&file_name);
    let dest_path = state.books_dir().join(format!("{id}.pdf"));

    fs::copy(src_path, &dest_path).map_err(|e| format!("Failed to store PDF in library: {e}"))?;
    let file_size = fs::metadata(&dest_path).map(|m| m.len()).unwrap_or(0);

    let book = Book {
        id,
        hash,
        title,
        author: None,
        file_name,
        stored_path: dest_path.to_string_lossy().to_string(),
        file_size,
        total_pages: 0,
        current_page: 1,
        scroll_ratio: 0.0,
        zoom: 1.0,
        cover_data_url: None,
        bookmarks: Vec::new(),
        notes: Vec::new(),
        is_favorite: false,
        shelf: "reading".to_string(),
        reading_seconds: 0,
        added_at: now.clone(),
        last_read_at: Some(now),
    };

    store.books.push(book.clone());
    state.save_store(&store)?;

    Ok(ImportResult {
        book,
        already_existed: false,
    })
}

#[tauri::command]
pub fn import_pdf_bytes(
    file_name: String,
    bytes: Vec<u8>,
    state: State<AppState>,
) -> Result<ImportResult, String> {
    if bytes.is_empty() {
        return Err("The uploaded PDF file is empty.".to_string());
    }
    let hash = hash_bytes_sha256(&bytes);
    let now = Utc::now().to_rfc3339();

    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    if let Some(existing) = store.books.iter_mut().find(|b| b.hash == hash) {
        if !Path::new(&existing.stored_path).exists() {
            let _ = fs::write(&existing.stored_path, &bytes);
        }
        existing.last_read_at = Some(now);
        let cloned = existing.clone();
        state.save_store(&store)?;
        return Ok(ImportResult {
            book: cloned,
            already_existed: true,
        });
    }

    let id = Uuid::new_v4().to_string();
    let title = clean_title_from_filename(&file_name);
    let dest_path = state.books_dir().join(format!("{id}.pdf"));
    fs::write(&dest_path, &bytes).map_err(|e| format!("Failed to store PDF: {e}"))?;

    let book = Book {
        id,
        hash,
        title,
        author: None,
        file_name,
        stored_path: dest_path.to_string_lossy().to_string(),
        file_size: bytes.len() as u64,
        total_pages: 0,
        current_page: 1,
        scroll_ratio: 0.0,
        zoom: 1.0,
        cover_data_url: None,
        bookmarks: Vec::new(),
        notes: Vec::new(),
        is_favorite: false,
        shelf: "reading".to_string(),
        reading_seconds: 0,
        added_at: now.clone(),
        last_read_at: Some(now),
    };

    store.books.push(book.clone());
    state.save_store(&store)?;

    Ok(ImportResult {
        book,
        already_existed: false,
    })
}

#[tauri::command]
pub fn read_book_bytes(book_id: String, state: State<AppState>) -> Result<Response, String> {
    let stored_path = {
        let store = state.store.lock().map_err(|_| "State lock poisoned")?;
        store
            .books
            .iter()
            .find(|b| b.id == book_id)
            .map(|b| b.stored_path.clone())
            .ok_or_else(|| "Book not found in library.".to_string())?
    };

    let bytes = fs::read(&stored_path)
        .map_err(|e| format!("Could not read stored PDF file: {e}"))?;
    Ok(Response::new(bytes))
}

#[tauri::command]
pub fn update_reading_progress(
    book_id: String,
    current_page: u32,
    scroll_ratio: f64,
    total_pages: Option<u32>,
    zoom: Option<f64>,
    seconds_delta: Option<u64>,
    pages_turned_delta: Option<u32>,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    let sec_delta = seconds_delta.unwrap_or(0);
    let page_delta = pages_turned_delta.unwrap_or(0);

    let book = store
        .books
        .iter_mut()
        .find(|b| b.id == book_id)
        .ok_or_else(|| "Book not found".to_string())?;

    if let Some(tp) = total_pages {
        if tp > 0 {
            book.total_pages = tp;
        }
    }

    let safe_page = if book.total_pages > 0 {
        current_page.clamp(1, book.total_pages)
    } else {
        current_page.max(1)
    };
    book.current_page = safe_page;
    book.scroll_ratio = scroll_ratio.clamp(0.0, 1.0);
    if let Some(z) = zoom {
        book.zoom = z.clamp(0.4, 3.0);
    }
    book.reading_seconds += sec_delta;
    book.last_read_at = Some(Utc::now().to_rfc3339());

    if book.total_pages > 1 && book.current_page >= book.total_pages {
        book.shelf = "finished".to_string();
    } else if book.shelf == "want" && book.current_page > 1 {
        book.shelf = "reading".to_string();
    }

    record_daily_activity(&mut store.activity, sec_delta, page_delta);
    state.save_store(&store)?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn save_book_cover(
    book_id: String,
    cover_data_url: String,
    total_pages: Option<u32>,
    state: State<AppState>,
) -> Result<(), String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    if let Some(book) = store.books.iter_mut().find(|b| b.id == book_id) {
        book.cover_data_url = Some(cover_data_url);
        if let Some(tp) = total_pages {
            if tp > 0 {
                book.total_pages = tp;
            }
        }
        state.save_store(&store)?;
    }
    Ok(())
}

#[tauri::command]
pub fn update_book_meta(
    book_id: String,
    title: Option<String>,
    author: Option<String>,
    shelf: Option<String>,
    is_favorite: Option<bool>,
    cover_data_url: Option<String>,
    reset_cover: Option<bool>,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    let book = store
        .books
        .iter_mut()
        .find(|b| b.id == book_id)
        .ok_or_else(|| "Book not found".to_string())?;

    if let Some(t) = title {
        let trimmed = t.trim();
        if !trimmed.is_empty() {
            book.title = trimmed.to_string();
        }
    }
    if let Some(a) = author {
        let trimmed = a.trim();
        book.author = if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        };
    }
    if let Some(s) = shelf {
        book.shelf = s;
    }
    if let Some(fav) = is_favorite {
        book.is_favorite = fav;
    }
    if reset_cover.unwrap_or(false) {
        book.cover_data_url = None;
    } else if let Some(cov) = cover_data_url {
        if !cov.is_empty() {
            book.cover_data_url = Some(cov);
        }
    }

    state.save_store(&store)?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn delete_book(book_id: String, state: State<AppState>) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    if let Some(pos) = store.books.iter().position(|b| b.id == book_id) {
        let removed = store.books.remove(pos);
        let _ = fs::remove_file(&removed.stored_path);
        state.save_store(&store)?;
    }
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn add_bookmark(
    book_id: String,
    page: u32,
    label: String,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    let book = store
        .books
        .iter_mut()
        .find(|b| b.id == book_id)
        .ok_or_else(|| "Book not found".to_string())?;

    let trimmed = label.trim();
    let final_label = if trimmed.is_empty() {
        format!("Page {page}")
    } else {
        trimmed.to_string()
    };

    // Update existing bookmark on same page or add new one
    if let Some(existing) = book.bookmarks.iter_mut().find(|bm| bm.page == page) {
        existing.label = final_label;
    } else {
        book.bookmarks.push(Bookmark {
            id: Uuid::new_v4().to_string(),
            page,
            label: final_label,
            created_at: Utc::now().to_rfc3339(),
        });
        book.bookmarks.sort_by_key(|bm| bm.page);
    }

    state.save_store(&store)?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn remove_bookmark(
    book_id: String,
    bookmark_id: String,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    if let Some(book) = store.books.iter_mut().find(|b| b.id == book_id) {
        book.bookmarks.retain(|bm| bm.id != bookmark_id);
        state.save_store(&store)?;
    }
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn add_note(
    book_id: String,
    page: u32,
    text: String,
    quote: Option<String>,
    color: String,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    let book = store
        .books
        .iter_mut()
        .find(|b| b.id == book_id)
        .ok_or_else(|| "Book not found".to_string())?;

    book.notes.push(Note {
        id: Uuid::new_v4().to_string(),
        page,
        text: text.trim().to_string(),
        quote: quote.and_then(|q| {
            let t = q.trim().to_string();
            if t.is_empty() { None } else { Some(t) }
        }),
        color,
        created_at: Utc::now().to_rfc3339(),
    });
    book.notes.sort_by_key(|n| n.page);

    state.save_store(&store)?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn update_note(
    book_id: String,
    note_id: String,
    text: String,
    quote: Option<String>,
    color: String,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    let book = store
        .books
        .iter_mut()
        .find(|b| b.id == book_id)
        .ok_or_else(|| "Book not found".to_string())?;

    let note = book
        .notes
        .iter_mut()
        .find(|n| n.id == note_id)
        .ok_or_else(|| "Note not found".to_string())?;

    note.text = text.trim().to_string();
    note.quote = quote.and_then(|q| {
        let t = q.trim().to_string();
        if t.is_empty() { None } else { Some(t) }
    });
    note.color = color;

    state.save_store(&store)?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn delete_note(
    book_id: String,
    note_id: String,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    if let Some(book) = store.books.iter_mut().find(|b| b.id == book_id) {
        book.notes.retain(|n| n.id != note_id);
        state.save_store(&store)?;
    }
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn update_settings(
    mut settings: AppSettings,
    state: State<AppState>,
) -> Result<LibraryPayload, String> {
    let mut store = state.store.lock().map_err(|_| "State lock poisoned")?;
    settings.reader_name = settings.reader_name.trim().to_string();
    let valid_themes = ["gothic", "cozy", "carbon"];
    if !valid_themes.contains(&settings.theme.as_str()) {
        settings.theme = "carbon".to_string();
    }
    let valid_colors = ["pink", "lavender", "matcha", "peach", "sky"];
    if !valid_colors.contains(&settings.cozy_color.as_str()) {
        settings.cozy_color = "pink".to_string();
    }
    store.settings = settings;
    state.save_store(&store)?;
    Ok(AppState::build_payload(&store))
}

#[tauri::command]
pub fn export_notes_markdown(
    book_id: String,
    dest_path: String,
    state: State<AppState>,
) -> Result<(), String> {
    let store = state.store.lock().map_err(|_| "State lock poisoned")?;
    let book = store
        .books
        .iter()
        .find(|b| b.id == book_id)
        .ok_or_else(|| "Book not found".to_string())?;

    let mut md = String::new();
    md.push_str(&format!("# {} — Reading Journal\n\n", book.title));
    if let Some(author) = &book.author {
        md.push_str(&format!("*by {}*\n\n", author));
    }
    md.push_str(&format!(
        "- **Progress:** Page {} of {}\n",
        book.current_page, book.total_pages
    ));
    md.push_str(&format!(
        "- **Time Spent:** {} min\n\n",
        book.reading_seconds / 60
    ));

    if !book.bookmarks.is_empty() {
        md.push_str("## Bookmarks\n\n");
        for bm in &book.bookmarks {
            md.push_str(&format!("- **Page {}** — {}\n", bm.page, bm.label));
        }
        md.push('\n');
    }

    if !book.notes.is_empty() {
        md.push_str("## Margin Notes & Quotes\n\n");
        for note in &book.notes {
            md.push_str(&format!("### Page {}\n\n", note.page));
            if let Some(q) = &note.quote {
                md.push_str(&format!("> \"{}\"\n\n", q));
            }
            if !note.text.is_empty() {
                md.push_str(&format!("{}\n\n", note.text));
            }
        }
    }

    fs::write(&dest_path, md).map_err(|e| format!("Failed to export notes: {e}"))?;
    Ok(())
}
