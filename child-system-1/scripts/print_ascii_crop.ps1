Add-Type -AssemblyName System.Drawing
$b = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\header_crop_p2.png')
for ($y = 0; $y -lt $b.Height; $y += 3) {
    $line = ""
    for ($x = 0; $x -lt $b.Width; $x += 3) {
        $c = $b.GetPixel($x, $y)
        if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
            $line += "#"
        } else {
            $line += " "
        }
    }
    if ($line.Trim().Length -gt 0) {
        Write-Host "Y=$($y.ToString('D2')): $line"
    }
}
$b.Dispose()
