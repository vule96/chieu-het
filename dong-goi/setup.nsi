; Bộ cài Windows của bản 4.0.0, gọi từ windows.sh. Đổi số phiên bản ở đây khi ra bản mới.
Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!define APP "Chiếu Hết"
!define CU "Cờ vua sơn mài"
!define DIR "Chieu Het"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\vn.vule.covuasonmai"
Name "${APP}"
OutFile "Chieu-Het-Windows-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\${DIR}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Chieu Het.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"
VIProductVersion "4.0.0.0"
VIAddVersionKey /LANG=1066 "ProductName" "${APP}"
VIAddVersionKey /LANG=1066 "FileDescription" "${APP}"
VIAddVersionKey /LANG=1066 "FileVersion" "4.0.0"
VIAddVersionKey /LANG=1066 "LegalCopyright" "Vu Le"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Game cần Windows 64-bit."
    Abort
  ${EndIf}
FunctionEnd
Section
  SetOutPath "$INSTDIR"
  ; gỡ bản cũ tên "Cờ vua sơn mài"; điểm Elo nằm ở thư mục khác nên không mất
  Delete "$LOCALAPPDATA\Programs\Co Vua Son Mai\Co Vua Son Mai.exe"
  Delete "$LOCALAPPDATA\Programs\Co Vua Son Mai\WebView2Loader.dll"
  Delete "$LOCALAPPDATA\Programs\Co Vua Son Mai\Go cai dat.exe"
  RMDir "$LOCALAPPDATA\Programs\Co Vua Son Mai"
  Delete "$SMPROGRAMS\${CU}.lnk"
  Delete "$DESKTOP\${CU}.lnk"
  File "Chieu Het.exe"
  File "WebView2Loader.dll"
  WriteUninstaller "$INSTDIR\Go cai dat.exe"
  CreateShortCut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\Chieu Het.exe"
  CreateShortCut "$DESKTOP\${APP}.lnk" "$INSTDIR\Chieu Het.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "4.0.0"
  WriteRegStr HKCU "${UN}" "Publisher" "Vu Le"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Chieu Het.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Go cai dat.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
  WriteRegDWORD HKCU "${UN}" "NoRepair" 1
  ; WebView2 có sẵn trên Windows 11 và Windows 10 đã cập nhật. Thiếu thì mở trang tải của Microsoft.
  SetRegView 32
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ReadRegStr $1 HKCU "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${If} $0 == ""
  ${AndIf} $1 == ""
    MessageBox MB_YESNO "Máy chưa có WebView2 của Microsoft, game cần nó để chạy. Mở trang tải?" IDNO +2
    ExecShell "open" "https://go.microsoft.com/fwlink/p/?LinkId=2124703"
  ${EndIf}
SectionEnd
Section "Uninstall"
  Delete "$INSTDIR\Chieu Het.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\Go cai dat.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  DeleteRegKey HKCU "${UN}"
SectionEnd
