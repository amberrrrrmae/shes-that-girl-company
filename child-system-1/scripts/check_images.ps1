Add-Type -AssemblyName System.Drawing

function Crop-Image($file, $out, $x, $y, $w, $h) {
    $img = [System.Drawing.Image]::FromFile($file)
    $crop = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($crop)
    $src = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $dst = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
    $g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
    $crop.Save($out)
    $img.Dispose()
    $crop.Dispose()
    $g.Dispose()
}

$dir = 'C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded'
$out = 'C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910'

# Check p1 size
$p1 = [System.Drawing.Image]::FromFile("$dir\media_1795875349300_ffcda442.jpg")
Write-Host "P1: $($p1.Width)x$($p1.Height)"
$p1.Dispose()

# Check p2 size
$p2 = [System.Drawing.Image]::FromFile("$dir\media_1795875576832_25b83fc5.jpg")
Write-Host "P2: $($p2.Width)x$($p2.Height)"
$p2.Dispose()

# Check p3 size
$p3 = [System.Drawing.Image]::FromFile("$dir\media_1795875618621_f81a0186.jpg")
Write-Host "P3: $($p3.Width)x$($p3.Height)"
$p3.Dispose()
