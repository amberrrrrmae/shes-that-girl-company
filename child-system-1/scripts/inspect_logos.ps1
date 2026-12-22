Add-Type -AssemblyName System.Drawing
$fittePath = "C:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\sister-maisons\fitte-logo.png"
$allurePath = "C:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\sister-maisons\allure-logo.png"

$b = [System.Drawing.Bitmap]::FromFile($fittePath)
Write-Host "Fitte size: $($b.Width) x $($b.Height)"
Write-Host "Fitte corner: A=$($b.GetPixel(0,0).A), R=$($b.GetPixel(0,0).R), G=$($b.GetPixel(0,0).G), B=$($b.GetPixel(0,0).B)"
$b.Dispose()

$b2 = [System.Drawing.Bitmap]::FromFile($allurePath)
Write-Host "Allure size: $($b2.Width) x $($b2.Height)"
Write-Host "Allure corner: A=$($b2.GetPixel(0,0).A), R=$($b2.GetPixel(0,0).R), G=$($b2.GetPixel(0,0).G), B=$($b2.GetPixel(0,0).B)"
$b2.Dispose()
