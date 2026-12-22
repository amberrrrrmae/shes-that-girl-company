Add-Type -AssemblyName System.Drawing
$allureIn = "C:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\sister-maisons\allure-logo.png"
$allureOut = "C:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\sister-maisons\allure-logo-transparent.png"

$b = [System.Drawing.Bitmap]::FromFile($allureIn)
$bmp = new-object System.Drawing.Bitmap($b.Width, $b.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

# Background color in Allure is around (252, 244, 238)
for ($y = 0; $y -lt $b.Height; $y++) {
    for ($x = 0; $x -lt $b.Width; $x++) {
        $pixel = $b.GetPixel($x, $y)
        $dr = [Math]::Abs($pixel.R - 252)
        $dg = [Math]::Abs($pixel.G - 244)
        $db = [Math]::Abs($pixel.B - 238)
        $diff = ($dr + $dg + $db) / 3.0
        
        if ($diff -lt 15) {
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        } elseif ($diff -lt 35) {
            $alpha = [int](($diff - 15) / 20.0 * 255)
            $alpha = [Math]::Max(0, [Math]::Min(255, $alpha))
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $pixel.R, $pixel.G, $pixel.B))
        } else {
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $pixel.R, $pixel.G, $pixel.B))
        }
    }
}
$b.Dispose()
$bmp.Save($allureOut, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Host "Created allure-logo-transparent.png"
