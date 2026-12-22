Add-Type -AssemblyName System.Drawing

function Find-Markings($file) {
    $bmp = [System.Drawing.Bitmap]::FromFile($file)
    $w = $bmp.Width
    $h = $bmp.Height
    $blackPixels = @()
    for ($y = 0; $y -lt $h; $y += 2) {
        for ($x = 0; $x -lt $w; $x += 2) {
            $c = $bmp.GetPixel($x, $y)
            # Check for drawn black markings (R<40, G<40, B<40)
            if ($c.R -lt 35 -and $c.G -lt 35 -and $c.B -lt 35) {
                $blackPixels += [PSCustomObject]@{ X = $x; Y = $y }
            }
        }
    }
    $bmp.Dispose()
    Write-Host "Found $($blackPixels.Count) dark pixels in $file"
    if ($blackPixels.Count -gt 0) {
        $minX = ($blackPixels | Measure-Object -Property X -Minimum).Minimum
        $maxX = ($blackPixels | Measure-Object -Property X -Maximum).Maximum
        $minY = ($blackPixels | Measure-Object -Property Y -Minimum).Minimum
        $maxY = ($blackPixels | Measure-Object -Property Y -Maximum).Maximum
        Write-Host "Bounds: X=[$minX, $maxX], Y=[$minY, $maxY]"
    }
}

$dir = 'C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded'
Find-Markings "$dir\media_1795875349300_ffcda442.jpg"
Find-Markings "$dir\media_1795875576832_25b83fc5.jpg"
