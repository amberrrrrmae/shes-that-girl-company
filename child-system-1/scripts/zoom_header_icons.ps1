Add-Type -AssemblyName System.Drawing

$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')
# Let's crop X=800 to 1000, Y=80 to 160 at 2x zoom
$crop = New-Object System.Drawing.Bitmap(400, 160)
$g = [System.Drawing.Graphics]::FromImage($crop)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$src = New-Object System.Drawing.Rectangle(810, 95, 170, 55)
$dst = New-Object System.Drawing.Rectangle(0, 0, 400, 160)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\zoomed_header_icons.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Saved zoomed_header_icons.png"
