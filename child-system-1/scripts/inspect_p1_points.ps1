Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875349300_ffcda442.jpg')

$points = @()
for ($y = 0; $y -lt $bmp.Height; $y += 2) {
    for ($x = 0; $x -lt $bmp.Width; $x += 2) {
        $c = $bmp.GetPixel($x, $y)
        if ($c.R -lt 30 -and $c.G -lt 30 -and $c.B -lt 30) {
            $points += [PSCustomObject]@{ X = $x; Y = $y }
        }
    }
}
$bmp.Dispose()
Write-Host "Points in Photo 1: $($points.Count)"
# Let's inspect where they are
foreach ($p in $points) {
    Write-Host "($($p.X), $($p.Y))"
}
