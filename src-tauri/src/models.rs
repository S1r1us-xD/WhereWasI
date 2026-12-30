use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Bookmark {
    pub id: String,
    pub page: u32,
    pub label: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: String,
    pub page: u32,
    pub text: String,
    pub quote: Option<String>,
    pub color: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Book {
    pub id: String,
    pub hash: String,
    pub title: String,
    pub author: Option<String>,
    pub file_name: String,
    pub stored_path: String,
    pub file_size: u64,
    pub total_pages: u32,
    pub current_page: u32,
    pub scroll_ratio: f64,
    pub zoom: f64,
    pub cover_data_url: Option<String>,
    pub bookmarks: Vec<Bookmark>,
    pub notes: Vec<Note>,
    pub is_favorite: bool,
    pub shelf: String, // "reading" | "want" | "finished"
    pub reading_seconds: u64,
    pub added_at: String,
    pub last_read_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyActivity {
    pub date: String, // YYYY-MM-DD
    pub seconds: u64,
    pub pages_turned: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Reminder {
    pub id: String,
    pub title: String,
    pub message: String,
    pub kind: String, // "interval" | "time" | "once"
    pub interval_minutes: u32,
    pub time_hhmm: Option<String>, // "HH:MM" 24h for kind == "time"
    pub trigger_at_ms: Option<i64>, // epoch ms for kind == "once"
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    #[serde(default)]
    pub reader_name: String,
    #[serde(default = "default_theme")]
    pub theme: String, // "carbon" | "gothic" | "cozy"
    #[serde(default = "default_cozy_color")]
    pub cozy_color: String, // "pink" | "lavender" | "matcha" | "peach" | "sky"
    #[serde(default)]
    pub invert_pdf_colors: bool,
    #[serde(default = "default_layout")]
    pub default_layout: String, // "continuous" | "single" | "spread"
    #[serde(default)]
    pub auto_resume_on_launch: bool,
    #[serde(default = "default_true")]
    pub show_splash_on_launch: bool,
    #[serde(default = "default_true")]
    pub show_ambient_backdrop: bool,
    #[serde(default = "default_true")]
    pub show_reminders_bar: bool,
    #[serde(default = "default_break_mins")]
    pub break_reminder_minutes: u32,
    #[serde(default = "default_break_duration")]
    pub break_duration_seconds: u32,
    #[serde(default = "default_break_message")]
    pub break_message: String,
    #[serde(default)]
    pub rest_guard_hour: i32, // -1 = off, or hour (23, 0, 1, 2)
    #[serde(default)]
    pub reminders: Vec<Reminder>,
}

fn default_theme() -> String {
    "carbon".to_string()
}

fn default_cozy_color() -> String {
    "pink".to_string()
}

fn default_layout() -> String {
    "continuous".to_string()
}

fn default_true() -> bool {
    true
}

fn default_break_mins() -> u32 {
    45
}

fn default_break_duration() -> u32 {
    30
}

fn default_break_message() -> String {
    "Look away from the screen, stretch, and grab some water.".to_string()
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            reader_name: String::new(),
            theme: default_theme(),
            cozy_color: default_cozy_color(),
            invert_pdf_colors: false,
            default_layout: default_layout(),
            auto_resume_on_launch: false,
            show_splash_on_launch: true,
            show_ambient_backdrop: true,
            show_reminders_bar: true,
            break_reminder_minutes: default_break_mins(),
            break_duration_seconds: default_break_duration(),
            break_message: default_break_message(),
            rest_guard_hour: -1,
            reminders: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct LibraryStore {
    pub books: Vec<Book>,
    pub activity: Vec<DailyActivity>,
    pub settings: AppSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReadingStats {
    pub streak_days: u32,
    pub today_seconds: u64,
    pub total_seconds: u64,
    pub total_books: usize,
    pub finished_books: usize,
    pub total_bookmarks: usize,
    pub total_notes: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryPayload {
    pub books: Vec<Book>,
    pub settings: AppSettings,
    pub stats: ReadingStats,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportResult {
    pub book: Book,
    pub already_existed: bool,
}
