Add-Type -AssemblyName System.Drawing

$file = 'poise-on-paper\public\brand\four-pillars\sovereign-cutout.png'
$img = [System.Drawing.Bitmap]::FromFile($file)
Write-Host "Width: $($img.Width) Height: $($img.Height)"

# Check if there are non-transparent pixels in the bottom right corner
$brPixels = 0
for ($x = [Math]::Floor($img.Width * 0.7); $x -lt $img.Width; $x++) {
    for ($y = [Math]::Floor($img.Height * 0.7); $y -lt $img.Height; $y++) {
        $c = $img.GetPixel($x, $y)
        if ($c.A -gt 20) {
            $brPixels++
        }
    }
}
Write-Host "Non-transparent pixels in bottom right: $brPixels"
$img.Dispose()
