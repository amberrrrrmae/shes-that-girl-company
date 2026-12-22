Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')
$crop = New-Object System.Drawing.Bitmap(120, 80)
$g = [System.Drawing.Graphics]::FromImage($crop)
# The heart icon is around X=870 to 910
$src = New-Object System.Drawing.Rectangle(860, 90, 80, 60)
$dst = New-Object System.Drawing.Rectangle(0, 0, 80, 60)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\heart_detail_p2.png')

for ($y = 0; $y -lt $crop.Height; $y += 2) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 2) {
        $c = $crop.GetPixel($x, $y)
        # Check if drawn black
        if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
            $line += "@"
        } elseif ($c.R -gt 80 -and $c.R -lt 140 -and $c.G -lt 40 -and $c.B -lt 40) {
            # oxblood (heart)
            $line += "H"
        } else {
            $line += "."
        }
    }
    Write-Host "Y=$($y.ToString('D2')): $line"
}
$img.Dispose()
$crop.Dispose()
$g.Dispose()
