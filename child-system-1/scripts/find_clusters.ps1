Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')

$points = @()
for ($y = 0; $y -lt $bmp.Height; $y += 2) {
    for ($x = 0; $x -lt $bmp.Width; $x += 2) {
        $c = $bmp.GetPixel($x, $y)
        # Black drawing ink
        if ($c.R -lt 30 -and $c.G -lt 30 -and $c.B -lt 30) {
            $points += [PSCustomObject]@{ X = $x; Y = $y }
        }
    }
}
$bmp.Dispose()
Write-Host "Total ink points: $($points.Count)"

# Cluster points by distance
$clusters = @()
foreach ($pt in $points) {
    $found = $false
    for ($i = 0; $i -lt $clusters.Count; $i++) {
        $cl = $clusters[$i]
        if ([Math]::Abs($pt.X - $cl.CenterX) -lt 80 -and [Math]::Abs($pt.Y - $cl.CenterY) -lt 80) {
            $cl.Points += $pt
            $cl.MinX = [Math]::Min($cl.MinX, $pt.X)
            $cl.MaxX = [Math]::Max($cl.MaxX, $pt.X)
            $cl.MinY = [Math]::Min($cl.MinY, $pt.Y)
            $cl.MaxY = [Math]::Max($cl.MaxY, $pt.Y)
            $cl.CenterX = ($cl.MinX + $cl.MaxX) / 2
            $cl.CenterY = ($cl.MinY + $cl.MaxY) / 2
            $found = $true
            break
        }
    }
    if (-not $found) {
        $clusters += [PSCustomObject]@{
            MinX = $pt.X; MaxX = $pt.X; MinY = $pt.Y; MaxY = $pt.Y
            CenterX = $pt.X; CenterY = $pt.Y
            Points = @($pt)
        }
    }
}

foreach ($cl in $clusters) {
    if ($cl.Points.Count -gt 20) {
        Write-Host "Cluster with $($cl.Points.Count) points: X=[$($cl.MinX), $($cl.MaxX)], Y=[$($cl.MinY), $($cl.MaxY)]"
    }
}
