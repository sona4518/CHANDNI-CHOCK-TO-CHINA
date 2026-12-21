Unicode True
!include "MUI2.nsh"
Name "Chandni Chowk to China"
OutFile "../dist/CCTC-Setup-${ARCH}.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\CCTC"
SetCompressor /FINAL zlib
!define MUI_ICON "../app.ico"
!define MUI_UNICON "../app.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\CCTC.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "../out/CCTC-win32-${ARCH}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Chandni Chowk to China.lnk" "$INSTDIR\CCTC.exe"
  CreateShortcut "$DESKTOP\Chandni Chowk to China.lnk" "$INSTDIR\CCTC.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CCTC" "DisplayName" "Chandni Chowk to China"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CCTC" "DisplayVersion" "1.10.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CCTC" "DisplayIcon" "$INSTDIR\CCTC.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CCTC" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\Chandni Chowk to China.lnk"
  Delete "$DESKTOP\Chandni Chowk to China.lnk"
  !include "remove-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CCTC"
SectionEnd
