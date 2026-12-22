Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\header_user_drawing.png')

Write-Host "Width: $($crop.Width) Height: $($crop.Height)"
for ($y = 0; $y -lt $crop.Height; $y += 10) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 6) {
        $c = $crop.GetPixel($x, $y)
        if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
            $line += "@"
        } elseif ($c.R -gt 70 -and $c.R -lt 140 -and $c.G -lt 40) {
            $line += "X"
        } else {
            $line += "."
        }
    }
    if ($line.Contains("@")) {
        Write-Host "Y=$($y.ToString('D3')): $line"
    }
}
$crop.Dispose()
