mod commands;
mod models;
mod storage;

use storage::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let launch_file = std::env::args()
        .skip(1)
        .find(|arg| arg.to_lowercase().ends_with(".pdf"));

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(move |app| {
            // Portable mode: if `portable.txt` or a `data/` directory sits next to WhereWasI.exe,
            // store library.json and books/ right inside `<exe_dir>/data/`.
            let portable_dir = std::env::current_exe()
                .ok()
                .and_then(|exe| exe.parent().map(|p| p.to_path_buf()))
                .filter(|dir| dir.join("portable.txt").exists() || dir.join("data").is_dir())
                .map(|dir| dir.join("data"));

            let data_dir = match portable_dir {
                Some(p) => p,
                None => app
                    .path()
                    .app_data_dir()
                    .expect("Failed to resolve app data directory"),
            };

            let state = AppState::initialize(data_dir, launch_file)
                .expect("Failed to initialize WhereWasI? library store");
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_library,
            commands::take_launch_file,
            commands::import_pdf_from_path,
            commands::import_pdf_bytes,
            commands::read_book_bytes,
            commands::update_reading_progress,
            commands::save_book_cover,
            commands::update_book_meta,
            commands::delete_book,
            commands::add_bookmark,
            commands::remove_bookmark,
            commands::add_note,
            commands::update_note,
            commands::delete_note,
            commands::update_settings,
            commands::export_notes_markdown,
        ])
        .run(tauri::generate_context!())
        .expect("error while running WhereWasI?");
}
