Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795848758013_88ab3d26.jpg"
$outPath = "c:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\cloud-strip-straight.png"

$src = New-Object System.Drawing.Bitmap($filePath)
[int]$w = $src.Width
[int]$minY = 90
[int]$maxY = 235
[int]$cropH = $maxY - $minY

$dst = New-Object System.Drawing.Bitmap($w, $cropH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

for ($x = 0; $x -lt $w; $x++) {
    for ($y = 0; $y -lt $cropH; $y++) {
        [int]$srcY = $minY + $y
        $p = $src.GetPixel($x, $srcY)
        [int]$diff = (255 - $p.R) + (255 - $p.G) + (255 - $p.B)
        
        if ($diff -le 6) {
            # Pure white background -> transparent
            $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 255, 255, 255))
        } elseif ($diff -lt 25) {
            # Soft feathered edge
            [int]$alpha = [int](($diff - 6) / 19.0 * 255)
            if ($alpha -gt 255) { $alpha = 255 }
            if ($alpha -lt 0) { $alpha = 0 }
            $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $p.R, $p.G, $p.B))
        } else {
            # Cloud body -> fully opaque
            $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $p.R, $p.G, $p.B))
        }
    }
}

$dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$src.Dispose()
$dst.Dispose()
Write-Output "Successfully saved $outPath"
