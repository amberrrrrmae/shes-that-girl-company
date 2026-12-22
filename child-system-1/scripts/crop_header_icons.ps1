Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')
# Let's crop X=800 to 960, Y=80 to 160
$crop = New-Object System.Drawing.Bitmap(160, 80)
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle(820, 90, 160, 80)
$dst = New-Object System.Drawing.Rectangle(0, 0, 160, 80)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\header_icons_crop.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Saved header_icons_crop.png"
