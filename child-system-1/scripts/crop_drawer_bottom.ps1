Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795877606659_5cf2db55.jpg')

# Let's check the bottom of the drawer: X=680 to 1000, Y=470 to 535
Write-Host "Image size: $($img.Width)x$($img.Height)"
$crop = New-Object System.Drawing.Bitmap(320, 65)
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle(680, 470, 320, 65)
$dst = New-Object System.Drawing.Rectangle(0, 0, 320, 65)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\drawer_bottom_exact.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Saved drawer_bottom_exact.png"
