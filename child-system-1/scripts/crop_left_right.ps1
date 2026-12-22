Add-Type -AssemblyName System.Drawing

$file = 'C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795879074800_0abb4316.jpg'
$img = [System.Drawing.Bitmap]::FromFile($file)

# Crop left icon (X=20 to 120, Y=220 to 360)
$cropL = New-Object System.Drawing.Bitmap 120, 140
$gL = [System.Drawing.Graphics]::FromImage($cropL)
$gL.DrawImage($img, (New-Object System.Drawing.Rectangle 0, 0, 120, 140), (New-Object System.Drawing.Rectangle 20, 240, 120, 140), [System.Drawing.GraphicsUnit]::Pixel)
$cropL.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\crop_left_x.png')

# Crop right button (X=420 to 520, Y=220 to 360)
$cropR = New-Object System.Drawing.Bitmap 120, 140
$gR = [System.Drawing.Graphics]::FromImage($cropR)
$gR.DrawImage($img, (New-Object System.Drawing.Rectangle 0, 0, 120, 140), (New-Object System.Drawing.Rectangle 420, 240, 120, 140), [System.Drawing.GraphicsUnit]::Pixel)
$cropR.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\crop_right_x.png')

$img.Dispose()
$cropL.Dispose()
$cropR.Dispose()
$gL.Dispose()
$gR.Dispose()
Write-Host "Saved crop_left_x.png and crop_right_x.png"
