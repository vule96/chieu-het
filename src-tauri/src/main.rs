// Không mở cửa sổ dòng lệnh kèm theo trên Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// Vỏ app: mở cửa sổ chạy www, và hai lệnh để cất phim trận đấu ra ổ đĩa. Luật cờ, máy đánh, hình ảnh đều ở www.
use std::{fs, path::PathBuf, process::Command};
use tauri::{
    ipc::{InvokeBody, Request},
    AppHandle, Manager,
};

/// Chỗ cất phim: thư mục Video của người dùng, không có thì Tải xuống, không có nữa thì thư mục nhà.
fn noi_cat(app: &AppHandle) -> Result<PathBuf, String> {
    let p = app.path();
    let goc = p.video_dir().or_else(|_| p.download_dir()).or_else(|_| p.home_dir()).map_err(|e| e.to_string())?;
    let d = goc.join("Chieu Het");
    fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}

/// Tên file do trang gửi sang. Chỉ nhận chữ, số, dấu cách, gạch và chấm, nên không thể trỏ ra ngoài thư mục phim.
fn ten_sach(ten: &str) -> Result<&str, String> {
    let chu = |c: char| c.is_ascii_alphanumeric() || " -_.".contains(c);
    let duoi = ten.ends_with(".mp4") || ten.ends_with(".webm");
    if duoi && ten.len() < 80 && !ten.starts_with('.') && ten.chars().all(chu) {
        Ok(ten)
    } else {
        Err("tên file không hợp lệ".into())
    }
}

/// Ghi phim ra ổ đĩa. Dữ liệu nằm nguyên trong thân yêu cầu, tên file ở tiêu đề `ten`. Trả đường dẫn đầy đủ.
#[tauri::command(async)]
fn luu_phim(app: AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(phim) = request.body() else {
        return Err("thiếu dữ liệu phim".into());
    };
    let ten = request.headers().get("ten").and_then(|v| v.to_str().ok()).ok_or("thiếu tên file")?;
    let duong = noi_cat(&app)?.join(ten_sach(ten)?);
    fs::write(&duong, phim).map_err(|e| e.to_string())?;
    Ok(duong.display().to_string())
}

/// Mở thư mục và chọn sẵn file phim vừa lưu.
#[tauri::command(async)]
fn mo_phim(app: AppHandle, ten: String) -> Result<(), String> {
    let duong = noi_cat(&app)?.join(ten_sach(&ten)?);
    #[cfg(target_os = "windows")]
    let mo = {
        use std::os::windows::process::CommandExt;
        Command::new("explorer").raw_arg(format!("/select,\"{}\"", duong.display())).spawn()
    };
    #[cfg(target_os = "macos")]
    let mo = Command::new("open").arg("-R").arg(&duong).spawn();
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    let mo = Command::new("xdg-open").arg(duong.parent().unwrap_or(&duong)).spawn();
    mo.map(|_| ()).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![luu_phim, mo_phim])
        .run(tauri::generate_context!())
        .expect("không khởi động được ứng dụng");
}
