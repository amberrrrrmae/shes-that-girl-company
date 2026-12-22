Add-Type -AssemblyName System.Drawing

$names = @('sovereign-cutout.png', 'muse-cutout.png', 'blueprint-cutout.png', 'sanctuary-cutout.png')
$outDir = 'C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910'

foreach ($n in $names) {
    $file = "poise-on-paper\public\brand\four-pillars\$n"
    $img = [System.Drawing.Bitmap]::FromFile($file)
    $w = $img.Width
    $h = $img.Height
    
    $cropW = [int]($w * 0.35)
    $cropH = [int]($h * 0.35)
    $crop = New-Object System.Drawing.Bitmap $cropW, $cropH
    $g = [System.Drawing.Graphics]::FromImage($crop)
    $src = New-Object System.Drawing.Rectangle ([int]($w - $cropW)), ([int]($h - $cropH)), $cropW, $cropH
    $dst = New-Object System.Drawing.Rectangle 0, 0, $cropW, $cropH
    $g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
    
    $outPath = "$outDir\crop_wm_$n"
    $crop.Save($outPath)
    Write-Host "Saved $outPath"
    
    $img.Dispose()
    $crop.Dispose()
    $g.Dispose()
}
