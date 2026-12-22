Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\full_header_p2.png')

for ($x = 0; $x -lt $crop.Width; $x += 10) {
    $hasDark = $false
    for ($y = 0; $y -lt $crop.Height; $y += 2) {
        $c = $crop.GetPixel($x, $y)
        if (($c.R -lt 150 -and $c.G -lt 50) -or ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40)) {
            $hasDark = $true
            break
        }
    }
    if ($hasDark) {
        $realX = 700 + $x
        Write-Host "Active icon / content at X=$realX"
    }
}
$crop.Dispose()
