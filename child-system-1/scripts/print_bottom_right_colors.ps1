Add-Type -AssemblyName System.Drawing
$crop = [System.Drawing.Bitmap]::FromFile('C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\inspect_bottom_right.png')

# The crop is 424 wide (X=600 to 1024), 125 high (Y=450 to 575)
# In screen coordinates, Windows taskbar is around Y=535 to 575
# The browser content is Y=450 to 535
Write-Host "Width: $($crop.Width) Height: $($crop.Height)"
for ($y = 0; $y -lt $crop.Height; $y += 5) {
    $line = ""
    for ($x = 0; $x -lt $crop.Width; $x += 6) {
        $c = $crop.GetPixel($x, $y)
        if ($c.R -gt 250 -and $c.G -gt 250 -and $c.B -gt 250) {
            $line += "W" # pure white
        } elseif ($c.R -gt 240 -and $c.G -gt 230 -and $c.B -gt 180) {
            $line += "." # cream / butter
        } elseif ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
            $line += "@" # black / dark
        } elseif ($c.R -gt 60 -and $c.R -lt 140 -and $c.G -lt 40) {
            $line += "O" # oxblood
        } else {
            $line += " "
        }
    }
    Write-Host "Y=$($y.ToString('D2')): $line"
}
$crop.Dispose()
