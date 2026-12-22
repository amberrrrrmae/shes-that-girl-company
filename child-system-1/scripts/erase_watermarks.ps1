Add-Type -AssemblyName System.Drawing

$names = @('sovereign-cutout.png', 'muse-cutout.png', 'blueprint-cutout.png', 'sanctuary-cutout.png')

foreach ($n in $names) {
    $file = "poise-on-paper\public\brand\four-pillars\$n"
    # Load bitmap and make a copy so file is not locked
    $orig = [System.Drawing.Bitmap]::FromFile($file)
    $bmp = New-Object System.Drawing.Bitmap($orig.Width, $orig.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.DrawImage($orig, 0, 0)
    $orig.Dispose()
    $g.Dispose()
    
    $erasedCount = 0
    # The watermark sits at X >= 1650 and Y >= 1650
    for ($y = 1600; $y -lt $bmp.Height; $y++) {
        for ($x = 1600; $x -lt $bmp.Width; $x++) {
            $c = $bmp.GetPixel($x, $y)
            if ($c.A -gt 0) {
                $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
                $erasedCount++
            }
        }
    }
    
    # Save back to file
    $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Erased $erasedCount watermark pixels from $n"
}
