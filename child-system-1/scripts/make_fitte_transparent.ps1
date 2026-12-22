Add-Type -AssemblyName System.Drawing
$fitteIn = "C:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\sister-maisons\fitte-logo.png"
$fitteOut = "C:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\sister-maisons\fitte-logo-transparent.png"

$b = [System.Drawing.Bitmap]::FromFile($fitteIn)
$bmp = new-object System.Drawing.Bitmap($b.Width, $b.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

# Background color in Fitte is around (247, 243, 231)
# Foreground line art is reddish/brown (around R:170, G:95, B:75)
for ($y = 0; $y -lt $b.Height; $y++) {
    for ($x = 0; $x -lt $b.Width; $x++) {
        $pixel = $b.GetPixel($x, $y)
        # Calculate distance from background cream
        $dr = [Math]::Abs($pixel.R - 247)
        $dg = [Math]::Abs($pixel.G - 243)
        $db = [Math]::Abs($pixel.B - 231)
        $diff = ($dr + $dg + $db) / 3.0
        
        # If very close to background cream, make transparent
        if ($diff -lt 18) {
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        } elseif ($diff -lt 40) {
            # Smooth anti-aliasing edge
            $alpha = [int](($diff - 18) / 22.0 * 255)
            $alpha = [Math]::Max(0, [Math]::Min(255, $alpha))
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $pixel.R, $pixel.G, $pixel.B))
        } else {
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $pixel.R, $pixel.G, $pixel.B))
        }
    }
}
$b.Dispose()
$bmp.Save($fitteOut, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Host "Created fitte-logo-transparent.png"
