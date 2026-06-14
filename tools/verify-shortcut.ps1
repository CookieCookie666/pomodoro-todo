$path = 'D:\10133\deskstop\番茄钟.lnk'
if (Test-Path $path) {
    $sh = (New-Object -ComObject WScript.Shell).CreateShortcut($path)
    Write-Output "Name: 番茄钟.lnk"
    Write-Output "Target: $($sh.TargetPath)"
    Write-Output "WorkingDir: $($sh.WorkingDirectory)"
    Write-Output "Icon: $($sh.IconLocation)"
    Write-Output "Status: READY"
} else {
    Write-Output "Not found, listing .lnk files:"
    Get-ChildItem 'D:\10133\deskstop\*.lnk' | Select-Object Name
}
