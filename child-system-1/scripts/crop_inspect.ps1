Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795875576832_25b83fc5.jpg')
Write-Host "Width: $($img.Width) Height: $($img.Height)"
$crop = New-Object System.Drawing.Bitmap(350, 160)
$g = [System.Drawing.Graphics]::FromImage($crop)
$srcRect = New-Object System.Drawing.Rectangle(($img.Width - 350), 0, 350, 160)
$dstRect = New-Object System.Drawing.Rectangle(0, 0, 350, 160)
$g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\inspect_p2_topright.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Done"
