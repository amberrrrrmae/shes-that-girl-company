Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\header_icons_crop.png')

# Search is at src X ~800, Heart ~840, User ~890, Cart ~940
# In this crop, src X is offset by 820:
# Heart is around crop X: 15 to 55
# User is around crop X: 65 to 105
# Cart is around crop X: 115 to 155

Write-Host "Width: $($crop.Width) Height: $($crop.Height)"
for ($y = 0; $y -lt $crop.Height; $y += 3) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 2) {
        $c = $crop.GetPixel($x, $y)
        if ($c.R -lt 30 -and $c.G -lt 30 -and $c.B -lt 30) {
            $line += "@" # user drawn ink
        } elseif ($c.R -gt 60 -and $c.R -lt 140 -and $c.G -lt 30) {
            $line += "X" # icon ink
        } else {
            $line += "."
        }
    }
    Write-Host "Y=$($y.ToString('D2')): $line"
}
$crop.Dispose()
