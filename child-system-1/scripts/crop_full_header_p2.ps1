Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')
# Crop the entire header: X=700 to 1024, Y=80 to 160
$crop = New-Object System.Drawing.Bitmap(324, 80)
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle(700, 80, 324, 80)
$dst = New-Object System.Drawing.Rectangle(0, 0, 324, 80)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\full_header_p2.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Saved full_header_p2.png"
