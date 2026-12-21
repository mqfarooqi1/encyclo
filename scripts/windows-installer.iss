#ifndef AppVersion
  #define AppVersion "0.4.0"
#endif
#ifndef AppId
  #define AppId "ModernEncarta.Encyclo"
#endif

[Setup]
AppId={#AppId}
AppName=Modern Encarta
AppVersion={#AppVersion}
AppPublisher=Modern Encarta / World Explorer
AppPublisherURL=https://github.com/mqfarooqi1/encyclo
DefaultDirName={localappdata}\Programs\Modern Encarta
DefaultGroupName=Modern Encarta
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist
OutputBaseFilename=ModernEncarta-windows-setup
UninstallDisplayIcon={app}\ModernEncarta.exe
Compression=lzma2
RestartApplications=no
WizardStyle=modern

[Tasks]
Name: "startmenu"; Description: "Create a Start menu shortcut"; GroupDescription: "Shortcuts"
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts"

[Files]
Source: "..\dist\ModernEncarta.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\Modern Encarta"; Filename: "{app}\ModernEncarta.exe"; Tasks: startmenu
Name: "{userdesktop}\Modern Encarta"; Filename: "{app}\ModernEncarta.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\ModernEncarta.exe"; Description: "Open Modern Encarta"; Flags: nowait postinstall skipifsilent
