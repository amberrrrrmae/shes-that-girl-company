Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795848758013_88ab3d26.jpg"
$bmp = New-Object System.Drawing.Bitmap($filePath)

$minY = 9999
$maxY = 0

for ($x = 0; $x -lt $bmp.Width; $x++) {
    for ($y = 0; $y -lt $bmp.Height; $y++) {
        $p = $bmp.GetPixel($x, $y)
        $diff = (255 - $p.R) + (255 - $p.G) + (255 - $p.B)
        if ($diff -gt 15) {
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

Write-Output "Cloud Y Range: minY=$minY, maxY=$maxY"
$bmp.Dispose()
