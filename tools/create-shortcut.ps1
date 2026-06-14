$projectDir = 'D:\10133\Appdate\AI\Program\trae_projects\FirstClaude\pomodoro-todo'
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcutPath = $desktop + '\番茄钟.lnk'
$targetPath = $projectDir + '\launch.vbs'
$iconPath = $projectDir + '\assets\icon.ico'

$WshShell = New-Object -ComObject WScript.Shell
$shortcut = $WshShell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $targetPath
$shortcut.WorkingDirectory = $projectDir
$shortcut.IconLocation = $iconPath
$shortcut.Description = 'Pomodoro + Todo'
$shortcut.Save()

Write-Output "Shortcut created at: $shortcutPath"
Write-Output "Target: $targetPath"
