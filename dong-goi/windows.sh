#!/bin/sh
# Tạo bộ cài Windows ngay trên Mac hoặc Linux, không cần máy Windows.
#   Mac:   brew install mingw-w64 makensis
#   Linux: apt install gcc-mingw-w64-x86-64 nsis
#   Cả hai: rustup target add x86_64-pc-windows-gnu
set -e
cd "$(dirname "$0")/../src-tauri"
T=x86_64-pc-windows-gnu
touch build.rs src/main.rs   # để cargo nhúng lại www/ mới nhất
cargo build --release --features tauri/custom-protocol --target $T
cd ../dong-goi
cp ../src-tauri/target/$T/release/chieu-het.exe "Chieu Het.exe"
cp ../src-tauri/target/$T/release/WebView2Loader.dll ../src-tauri/icons/icon.ico .
makensis -V2 setup.nsi
rm -f "Chieu Het.exe" WebView2Loader.dll icon.ico
ls -la Chieu-Het-Windows-Setup.exe
