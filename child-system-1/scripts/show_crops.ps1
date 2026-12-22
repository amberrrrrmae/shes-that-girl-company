Add-Type -AssemblyName System.Drawing

function Show-Ascii($path) {
    $bmp = [System.Drawing.Bitmap]::FromFile($path)
    Write-Host "=== $path ($($bmp.Width)x$($bmp.Height)) ==="
    for ($y = 0; $y -lt $bmp.Height; $y += 6) {
        $line = ""
        for ($x = 0; $x -lt $bmp.Width; $x += 3) {
            $c = $bmp.GetPixel($x, $y)
            if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
                $line += "@" # black user drawing
            } elseif ($c.R -gt 70 -and $c.R -lt 140 -and $c.G -lt 40) {
                $line += "X" # oxblood
            } else {
                $line += "."
            }
        }
        Write-Host "Y=$($y.ToString('D2')): $line"
    }
    $bmp.Dispose()
}

Show-Ascii "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\crop_left_x.png"
Show-Ascii "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\crop_right_x.png"
