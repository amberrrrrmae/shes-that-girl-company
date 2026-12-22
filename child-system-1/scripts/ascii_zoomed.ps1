Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\zoomed_header_icons.png')

Write-Host "--- Zoomed Icons ASCII Map ---"
for ($y = 0; $y -lt $crop.Height; $y += 6) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 4) {
        $c = $crop.GetPixel($x, $y)
        if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
            $line += "@"
        } elseif ($c.R -gt 60 -and $c.R -lt 140 -and $c.G -lt 30) {
            $line += "X"
        } else {
            $line += " "
        }
    }
    Write-Host "Y=$($y.ToString('D2')): $line"
}
$crop.Dispose()
