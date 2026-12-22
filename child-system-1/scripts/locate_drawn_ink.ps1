Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\full_header_p2.png')

for ($y = 0; $y -lt $crop.Height; $y += 3) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 3) {
        $c = $crop.GetPixel($x, $y)
        if ($c.R -lt 30 -and $c.G -lt 30 -and $c.B -lt 30) {
            $line += "@" # user drawn ink
        } elseif ($c.R -gt 60 -and $c.R -lt 140 -and $c.G -lt 30) {
            $line += "X" # oxblood
        } else {
            $line += "."
        }
    }
    if ($line.Contains("@")) {
        Write-Host "Y=$($y.ToString('D2')): $line"
    }
}
$crop.Dispose()
