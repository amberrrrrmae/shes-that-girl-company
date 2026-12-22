Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\verify_user_circle_p2.png')

for ($y = 0; $y -lt $crop.Height; $y += 3) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 2) {
        $c = $crop.GetPixel($x, $y)
        # Check if black ink (user drawn)
        if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
            $line += "@"
        } elseif ($c.R -gt 70 -and $c.R -lt 140 -and $c.G -lt 30) {
            # oxblood (button / icon)
            $line += "O"
        } elseif ($c.R -gt 240 -and $c.G -gt 230 -and $c.B -gt 180) {
            # cream / butter background
            $line += "."
        } else {
            $line += " "
        }
    }
    Write-Host "Y=$($y.ToString('D2')): $line"
}
$crop.Dispose()
