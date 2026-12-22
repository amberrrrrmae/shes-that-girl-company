Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\check-transition-customizer.png"
$bmp = New-Object System.Drawing.Bitmap($filePath)
Write-Output "Screenshot size: $($bmp.Width) x $($bmp.Height)"

for ($y = 50; $y -lt 300; $y += 30) {
    $p = $bmp.GetPixel(700, $y)
    Write-Output "y=$($y) R=$($p.R) G=$($p.G) B=$($p.B)"
}
$bmp.Dispose()
