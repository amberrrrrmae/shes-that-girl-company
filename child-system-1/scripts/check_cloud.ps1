Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795847444943_ebcda485.jpg"
$bmp = New-Object System.Drawing.Bitmap($filePath)
Write-Output "Dimensions: $($bmp.Width) x $($bmp.Height)"
$pixel = $bmp.GetPixel(10, 10)
Write-Output "Pixel 10,10: R=$($pixel.R), G=$($pixel.G), B=$($pixel.B), A=$($pixel.A)"
$bmp.Dispose()
