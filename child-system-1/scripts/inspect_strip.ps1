Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795848758013_88ab3d26.jpg"
$bmp = New-Object System.Drawing.Bitmap($filePath)
Write-Output "Dimensions: $($bmp.Width) x $($bmp.Height)"
$p = $bmp.GetPixel(10, 10)
Write-Output "Top-left pixel: R=$($p.R) G=$($p.G) B=$($p.B)"
$pBot = $bmp.GetPixel(100, $bmp.Height - 10)
Write-Output "Bottom pixel: R=$($pBot.R) G=$($pBot.G) B=$($pBot.B)"
$bmp.Dispose()
