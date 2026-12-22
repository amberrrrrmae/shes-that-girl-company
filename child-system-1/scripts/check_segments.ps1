Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\zoomed_header_icons.png')

# 400 wide:
# Segment 1: X = 0 to 90 (Search)
# Segment 2: X = 90 to 190 (Heart)
# Segment 3: X = 190 to 290 (User)
# Segment 4: X = 290 to 390 (Cart)

for ($seg = 0; $seg -lt 4; $seg++) {
    $minX = $seg * 100
    $maxX = ($seg + 1) * 100
    $drawnPoints = 0
    for ($x = $minX; $x -lt $maxX; $x++) {
        for ($y = 0; $y -lt $crop.Height; $y++) {
            $c = $crop.GetPixel($x, $y)
            if ($c.R -lt 30 -and $c.G -lt 30 -and $c.B -lt 30) {
                $drawnPoints++
            }
        }
    }
    Write-Host "Segment $seg (X=$minX..$maxX) has $drawnPoints user ink points"
}
$crop.Dispose()
