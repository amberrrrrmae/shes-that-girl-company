Add-Type -AssemblyName System.Drawing

function Inspect-Watermark($name) {
    $file = "poise-on-paper\public\brand\four-pillars\$name"
    $img = [System.Drawing.Bitmap]::FromFile($file)
    $w = $img.Width
    $h = $img.Height
    Write-Host "=== $name ($w x $h) ==="
    
    # The journal is in the center, and watermark is at bottom-right
    # Let's find isolated pixels in bottom right quadrant
    $wmPixels = @()
    for ($y = [Math]::Floor($h * 0.55); $y -lt $h; $y += 4) {
        for ($x = [Math]::Floor($w * 0.55); $x -lt $w; $x += 4) {
            $c = $img.GetPixel($x, $y)
            if ($c.A -gt 15) {
                $wmPixels += [PSCustomObject]@{ X = $x; Y = $y; A = $c.A }
            }
        }
    }
    Write-Host "Bottom-right points: $($wmPixels.Count)"
    if ($wmPixels.Count -gt 0) {
        $minX = ($wmPixels | Measure-Object -Property X -Minimum).Minimum
        $maxX = ($wmPixels | Measure-Object -Property X -Maximum).Maximum
        $minY = ($wmPixels | Measure-Object -Property Y -Minimum).Minimum
        $maxY = ($wmPixels | Measure-Object -Property Y -Maximum).Maximum
        Write-Host "Bounds: X=[$minX, $maxX], Y=[$minY, $maxY]"
    }
    $img.Dispose()
}

Inspect-Watermark "sovereign-cutout.png"
Inspect-Watermark "muse-cutout.png"
Inspect-Watermark "blueprint-cutout.png"
Inspect-Watermark "sanctuary-cutout.png"
