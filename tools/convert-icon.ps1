Add-Type -AssemblyName System.Drawing

$pngPath = 'D:\10133\Appdate\AI\Program\trae_projects\FirstClaude\pomodoro-todo\assets\example.png'
$icoPath = 'D:\10133\Appdate\AI\Program\trae_projects\FirstClaude\pomodoro-todo\assets\icon.ico'

$png = [System.Drawing.Image]::FromFile($pngPath)
Write-Output "Source: $($png.Width)x$($png.Height)"

# Standard icon sizes
$sizes = @(256, 128, 64, 48, 32, 16)

# Create icon from multiple resized bitmaps
$stream = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter($stream)

# ICO header
$writer.Write([UInt16]0)  # reserved
$writer.Write([UInt16]1)  # type: ICO
$writer.Write([UInt16]$sizes.Count)  # count

# Prepare BMP data and directory entries
$entries = @()
$imageData = @()

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.DrawImage($png, 0, 0, $size, $size)
    $g.Dispose()

    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $data = $ms.ToArray()
    $ms.Close()
    $bmp.Dispose()

    $entry = @{
        Width  = if ($size -eq 256) { 0 } else { $size }
        Height = if ($size -eq 256) { 0 } else { $size }
        Data   = $data
    }
    $entries += $entry
    $imageData += $data
    Write-Output "  Generated ${size}x${size} ($($data.Length) bytes)"
}

# Calculate offsets
$offset = 6 + (16 * $sizes.Count)  # header + directory entries

# Write directory entries
for ($i = 0; $i -lt $entries.Count; $i++) {
    $writer.Write([Byte]$entries[$i].Width)
    $writer.Write([Byte]$entries[$i].Height)
    $writer.Write([Byte]0)   # color palette
    $writer.Write([Byte]0)   # reserved
    $writer.Write([UInt16]1) # color planes
    $writer.Write([UInt16]32) # bpp
    $writer.Write([UInt32]$imageData[$i].Length) # image size
    $writer.Write([UInt32]$offset) # offset

    $offset += $imageData[$i].Length
}

# Write image data
foreach ($data in $imageData) {
    $writer.Write($data)
}

$writer.Flush()
[System.IO.File]::WriteAllBytes($icoPath, $stream.ToArray())
$stream.Close()

Write-Output "ICO saved: $icoPath ($([System.IO.FileInfo]::new($icoPath).Length) bytes)"

$png.Dispose()
