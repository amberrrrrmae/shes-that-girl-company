Add-Type -AssemblyName System.Drawing

$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')

# The header in 1024x575 image is roughly Y: 80 to 140, X: 800 to 1000
$crop = New-Object System.Drawing.Bitmap(250, 80)
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle(780, 85, 240, 70)
$dst = New-Object System.Drawing.Rectangle(0, 0, 240, 70)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\header_crop_p2.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Done"
