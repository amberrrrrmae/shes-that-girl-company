Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795877606659_5cf2db55.jpg')
Write-Host "Width: $($img.Width) Height: $($img.Height)"
$crop = New-Object System.Drawing.Bitmap(424, 125)
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle(600, 450, 424, 125)
$dst = New-Object System.Drawing.Rectangle(0, 0, 424, 125)
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\inspect_bottom_right.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host 'Saved inspect_bottom_right.png'
