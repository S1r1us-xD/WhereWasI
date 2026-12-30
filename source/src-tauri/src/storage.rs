use crate::models::{DailyActivity, LibraryPayload, LibraryStore, ReadingStats};
use chrono::{Local, NaiveDate};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub struct AppState {
    pub data_dir: PathBuf,
    pub store: Mutex<LibraryStore>,
    pub launch_file: Mutex<Option<String>>,
}

impl AppState {
    pub fn initialize(data_dir: PathBuf, launch_file: Option<String>) -> Result<Self, String> {
        fs::create_dir_all(&data_dir)
            .map_err(|e| format!("Failed to create app data directory: {e}"))?;
        let books_dir = data_dir.join("books");
        fs::create_dir_all(&books_dir)
            .map_err(|e| format!("Failed to create books directory: {e}"))?;

        let store_path = data_dir.join("library.json");
        let mut store = if store_path.exists() {
            let content = fs::read_to_string(&store_path)
                .map_err(|e| format!("Failed to read library.json: {e}"))?;
            serde_json::from_str::<LibraryStore>(&content).unwrap_or_default()
        } else {
            LibraryStore::default()
        };

        let mut needs_save = false;
        let valid_themes = ["gothic", "cozy", "carbon"];
        if !valid_themes.contains(&store.settings.theme.as_str()) {
            store.settings.theme = "carbon".to_string();
            needs_save = true;
        }
        let valid_colors = ["pink", "lavender", "matcha", "peach", "sky"];
        if !valid_colors.contains(&store.settings.cozy_color.as_str()) {
            store.settings.cozy_color = "pink".to_string();
            needs_save = true;
        }

        let state = Self {
            data_dir,
            store: Mutex::new(store),
            launch_file: Mutex::new(launch_file),
        };
        if needs_save {
            if let Ok(guard) = state.store.lock() {
                let _ = state.save_store(&guard);
            }
        }
        Ok(state)
    }

    pub fn books_dir(&self) -> PathBuf {
        self.data_dir.join("books")
    }

    pub fn save_store(&self, store: &LibraryStore) -> Result<(), String> {
        let store_path = self.data_dir.join("library.json");
        let tmp_path = self.data_dir.join("library.json.tmp");

        let json = serde_json::to_string_pretty(store)
            .map_err(|e| format!("Failed to serialize library: {e}"))?;

        let mut file = File::create(&tmp_path)
            .map_err(|e| format!("Failed to create temp library file: {e}"))?;
        file.write_all(json.as_bytes())
            .map_err(|e| format!("Failed to write temp library file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("Failed to sync temp library file: {e}"))?;
        drop(file);

        if fs::rename(&tmp_path, &store_path).is_err() {
            let _ = fs::remove_file(&store_path);
            fs::rename(&tmp_path, &store_path)
                .map_err(|e| format!("Failed to save library.json: {e}"))?;
        }
        Ok(())
    }

    pub fn build_payload(store: &LibraryStore) -> LibraryPayload {
        let mut books = store.books.clone();
        books.sort_by(|a, b| {
            let a_key = a.last_read_at.as_deref().unwrap_or(&a.added_at);
            let b_key = b.last_read_at.as_deref().unwrap_or(&b.added_at);
            b_key.cmp(a_key)
        });

        let stats = compute_stats(store);
        LibraryPayload {
            books,
            settings: store.settings.clone(),
            stats,
        }
    }
}

pub fn hash_file_sha256(path: &Path) -> Result<String, String> {
    let file = File::open(path).map_err(|e| format!("Could not open PDF file: {e}"))?;
    let mut reader = BufReader::with_capacity(64 * 1024, file);
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 64 * 1024];

    loop {
        let n = reader
            .read(&mut buf)
            .map_err(|e| format!("Failed while reading PDF: {e}"))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

pub fn hash_bytes_sha256(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hex::encode(hasher.finalize())
}

pub fn clean_title_from_filename(file_name: &str) -> String {
    let stem = Path::new(file_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Untitled Book");

    let cleaned = stem
        .replace(['_', '.'], " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");

    if cleaned.is_empty() {
        "Untitled Book".to_string()
    } else {
        cleaned
    }
}

pub fn record_daily_activity(
    activity: &mut Vec<DailyActivity>,
    seconds_delta: u64,
    pages_turned_delta: u32,
) {
    if seconds_delta == 0 && pages_turned_delta == 0 {
        return;
    }
    let today = Local::now().format("%Y-%m-%d").to_string();
    if let Some(entry) = activity.iter_mut().find(|a| a.date == today) {
        entry.seconds += seconds_delta;
        entry.pages_turned += pages_turned_delta;
    } else {
        activity.push(DailyActivity {
            date: today,
            seconds: seconds_delta,
            pages_turned: pages_turned_delta,
        });
    }
}

fn compute_stats(store: &LibraryStore) -> ReadingStats {
    let today_date = Local::now().date_naive();
    let today_str = today_date.format("%Y-%m-%d").to_string();

    let today_seconds = store
        .activity
        .iter()
        .find(|a| a.date == today_str)
        .map(|a| a.seconds)
        .unwrap_or(0);

    let active_dates: HashSet<NaiveDate> = store
        .activity
        .iter()
        .filter(|a| a.seconds >= 15 || a.pages_turned > 0)
        .filter_map(|a| NaiveDate::parse_from_str(&a.date, "%Y-%m-%d").ok())
        .collect();

    let mut streak_days: u32 = 0;
    let mut cursor = today_date;
    if !active_dates.contains(&cursor) {
        if let Some(prev) = cursor.pred_opt() {
            cursor = prev;
        }
    }
    while active_dates.contains(&cursor) {
        streak_days += 1;
        if let Some(prev) = cursor.pred_opt() {
            cursor = prev;
        } else {
            break;
        }
    }

    let total_seconds: u64 = store.books.iter().map(|b| b.reading_seconds).sum();
    let finished_books = store.books.iter().filter(|b| b.shelf == "finished").count();
    let total_bookmarks: usize = store.books.iter().map(|b| b.bookmarks.len()).sum();
    let total_notes: usize = store.books.iter().map(|b| b.notes.len()).sum();

    ReadingStats {
        streak_days,
        today_seconds,
        total_seconds,
        total_books: store.books.len(),
        finished_books,
        total_bookmarks,
        total_notes,
    }
}
