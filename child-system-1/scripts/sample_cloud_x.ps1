Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795847444943_ebcda485.jpg"
$bmp = New-Object System.Drawing.Bitmap($filePath)

# Sample along x for y = 250 (middle of cloud)
for ($x = 0; $x -lt $bmp.Width; $x += 50) {
    $p = $bmp.GetPixel($x, 250)
    Write-Output "x=$x : R=$($p.R) G=$($p.G) B=$($p.B)"
}

$bmp.Dispose()
