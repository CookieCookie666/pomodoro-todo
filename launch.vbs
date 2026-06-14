' Pomodoro + Todo — Silent Launcher
ProjectPath = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)

Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "D:\10133\Appdate\AI\Program\trae_projects\FirstClaude\pomodoro-todo"
WshShell.Run "cmd /c cd /d D:\10133\Appdate\AI\Program\trae_projects\FirstClaude\pomodoro-todo && npm start", 0, False
Set WshShell = Nothing
