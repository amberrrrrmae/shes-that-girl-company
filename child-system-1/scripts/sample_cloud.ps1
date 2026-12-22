Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795847444943_ebcda485.jpg"
$bmp = New-Object System.Drawing.Bitmap($filePath)

# Sample along y for x = 500 (middle)
for ($y = 0; $y -lt $bmp.Height; $y += 20) {
    $p = $bmp.GetPixel(500, $y)
    Write-Output "y=$y : R=$($p.R) G=$($p.G) B=$($p.B)"
}

$bmp.Dispose()
