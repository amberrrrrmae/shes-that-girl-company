Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\crop_wm_sovereign-cutout.png')

$points = @()
for ($y = 0; $y -lt $crop.Height; $y += 5) {
    for ($x = 0; $x -lt $crop.Width; $x += 5) {
        $c = $crop.GetPixel($x, $y)
        if ($c.A -gt 20) {
            $points += [PSCustomObject]@{ X = $x; Y = $y }
        }
    }
}
Write-Host "Points in crop: $($points.Count)"
# Find separate clusters
$minX = ($points | Measure-Object -Property X -Minimum).Minimum
$maxX = ($points | Measure-Object -Property X -Maximum).Maximum
$minY = ($points | Measure-Object -Property Y -Minimum).Minimum
$maxY = ($points | Measure-Object -Property Y -Maximum).Maximum
Write-Host "X=[$minX, $maxX], Y=[$minY, $maxY]"

# Let's print ASCII map of the crop
for ($y = 0; $y -lt $crop.Height; $y += 20) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 10) {
        $c = $crop.GetPixel($x, $y)
        if ($c.A -gt 20) {
            $line += "#"
        } else {
            $line += "."
        }
    }
    Write-Host "Y=$($y.ToString('D3')): $line"
}
$crop.Dispose()
