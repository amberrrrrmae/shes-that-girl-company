Add-Type -AssemblyName System.Drawing

$file = 'C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795879074800_0abb4316.jpg'
$img = [System.Drawing.Bitmap]::FromFile($file)
Write-Host "Width: $($img.Width) Height: $($img.Height)"

# Crop the top header area: Y=100 to 450
$cropW = $img.Width
$cropH = 350
$crop = New-Object System.Drawing.Bitmap $cropW, $cropH
$g = [System.Drawing.Graphics]::FromImage($crop)
$src = New-Object System.Drawing.Rectangle 0, 100, $cropW, $cropH
$dst = New-Object System.Drawing.Rectangle 0, 0, $cropW, $cropH
$g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)

$crop.Save('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\header_user_drawing.png')
$img.Dispose()
$crop.Dispose()
$g.Dispose()
Write-Host "Saved header_user_drawing.png"
