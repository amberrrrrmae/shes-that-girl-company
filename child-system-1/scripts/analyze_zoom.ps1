Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\check-seam-zoom.png"
$bmp = New-Object System.Drawing.Bitmap($filePath)

Write-Output "Image: $($bmp.Width) x $($bmp.Height)"

# Sample down a column at x=200, x=500, x=800, x=1100
for ($y = 200; $y -lt 350; $y += 10) {
    $p1 = $bmp.GetPixel(200, $y)
    $p2 = $bmp.GetPixel(700, $y)
    $p3 = $bmp.GetPixel(1200, $y)
    Write-Output "y=$($y) | x=200: ($($p1.R),$($p1.G),$($p1.B)) | x=700: ($($p2.R),$($p2.G),$($p2.B)) | x=1200: ($($p3.R),$($p3.G),$($p3.B))"
}

$bmp.Dispose()
