Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')
$crop = New-Object System.Drawing.Bitmap(160, 120)
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle(860, 40, 160, 120)
$dst = New-Object System.Drawing.Rectangle(0, 0, 160, 120)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\verify_user_circle_p2.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Saved verify_user_circle_p2.png"
