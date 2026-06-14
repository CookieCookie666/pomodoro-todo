$sh = (New-Object -ComObject WScript.Shell).CreateShortcut('D:\10133\deskstop\番茄钟.lnk')
Write-Output ("Target: " + $sh.TargetPath)
Write-Output ("Icon: " + $sh.IconLocation)
Write-Output ("WorkingDir: " + $sh.WorkingDirectory)
