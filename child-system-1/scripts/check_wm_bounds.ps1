Add-Type -AssemblyName System.Drawing

$names = @('sovereign-cutout.png', 'muse-cutout.png', 'blueprint-cutout.png', 'sanctuary-cutout.png')

foreach ($n in $names) {
    $file = "poise-on-paper\public\brand\four-pillars\$n"
    $img = [System.Drawing.Bitmap]::FromFile($file)
    $w = $img.Width
    $h = $img.Height
    
    # Check pixels in X > 1500, Y > 1500
    $pts = @()
    for ($y = 1400; $y -lt $h; $y += 5) {
        for ($x = 1400; $x -lt $w; $x += 5) {
            $c = $img.GetPixel($x, $y)
            if ($c.A -gt 15) {
                $pts += [PSCustomObject]@{ X = $x; Y = $y }
            }
        }
    }
    
    # Let's see the separate clusters in this region
    $minX = ($pts | Measure-Object -Property X -Minimum).Minimum
    $maxX = ($pts | Measure-Object -Property X -Maximum).Maximum
    $minY = ($pts | Measure-Object -Property Y -Minimum).Minimum
    $maxY = ($pts | Measure-Object -Property Y -Maximum).Maximum
    Write-Host "$n has $($pts.Count) points in X>1400, Y>1400: X=[$minX, $maxX], Y=[$minY, $maxY]"
    $img.Dispose()
}
