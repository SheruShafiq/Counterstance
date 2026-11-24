//! Counterstance.exe: the game, launched as a player launches it. No console: it starts the core (core\cs-core.exe beside it) on the
//! game (game\, beside it: a snapshot of the committed game, made by engine/tools/make-build.sh) in a borderless window over the whole
//! screen, titled Counterstance, and waits. What the core says goes to log.txt beside it; if the core stops with an error, the end of
//! that log is shown. Arguments are handed on to the core (and the game): --windowed opens a window instead of the whole screen.
#![windows_subsystem = "windows"]

use std::fs::File;
use std::process::Command;

fn main() {
    let here = std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.to_path_buf())).unwrap_or_default();
    let core = here.join("core").join("cs-core.exe");
    let game = here.join("game");
    let log_path = here.join("log.txt");
    if !core.is_file() || !game.join("index.html").is_file() {
        alert(&format!("Counterstance isn't complete here: {} needs core/cs-core.exe and game/index.html beside it.", here.display()));
        return;
    }
    let log = match File::create(&log_path) { Ok(f) => f, Err(e) => { alert(&format!("Can't write {}: {e}", log_path.display())); return; } };
    let extra: Vec<String> = std::env::args().skip(1).collect();
    let mut cmd = Command::new(&core);
    cmd.current_dir(&game).args(["engine/game/main.js", "--title=Counterstance", "--icon=icons/icon-512.png", "--every=60"]);
    if !extra.iter().any(|a| a == "--windowed") { cmd.arg("--fullscreen"); }
    cmd.args(extra.iter().filter(|a| *a != "--windowed"));
    if let Ok(l) = log.try_clone() { cmd.stdout(l); }
    cmd.stderr(log);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x0800_0000); } // CREATE_NO_WINDOW: no console for the core either
    match cmd.status() {
        Ok(s) if s.success() => {}
        Ok(s) => alert(&format!("Counterstance stopped ({s}).\n\n{}\n\nThe whole log: {}", tail(&log_path), log_path.display())),
        Err(e) => alert(&format!("Counterstance couldn't start {}: {e}", core.display())),
    }
}

/// The log's last lines
fn tail(path: &std::path::Path) -> String {
    let text = std::fs::read_to_string(path).unwrap_or_default();
    let lines: Vec<&str> = text.lines().collect();
    lines[lines.len().saturating_sub(12)..].join("\n")
}

#[cfg(windows)]
fn alert(text: &str) {
    #[link(name = "user32")]
    unsafe extern "system" { fn MessageBoxW(owner: *mut core::ffi::c_void, text: *const u16, caption: *const u16, kind: u32) -> i32; }
    let wide = |s: &str| s.encode_utf16().chain(Some(0)).collect::<Vec<u16>>();
    unsafe { MessageBoxW(std::ptr::null_mut(), wide(text).as_ptr(), wide("Counterstance").as_ptr(), 0x10); } // MB_ICONERROR
}
#[cfg(not(windows))]
fn alert(text: &str) { eprintln!("{text}"); }
