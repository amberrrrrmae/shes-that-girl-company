Add-Type -AssemblyName System.Drawing
$filePath = "C:\Users\Angelie\.gemini\antigravity\brain\01292456-9558-4bb8-8666-9b93db84f910\.user_uploaded\media_1795847444943_ebcda485.jpg"
$outPath = "c:\Users\Angelie\.gemini\antigravity\scratch\shes-that-girl\poise-on-paper\public\brand\watercolor-cloud-realistic.png"

$src = New-Object System.Drawing.Bitmap($filePath)
[int]$w = $src.Width
[int]$h = $src.Height

$dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

# 1. Identify pure background pixels using BFS from the edges
$isBg = New-Object "bool[,]" $w, $h
$queue = New-Object System.Collections.Queue

for ($x = 0; $x -lt $w; $x++) {
    $pTop = $src.GetPixel($x, 0)
    if ($pTop.R -ge 248 -and $pTop.G -ge 248 -and $pTop.B -ge 248) {
        $isBg[$x, 0] = $true
        $queue.Enqueue([System.Drawing.Point]::new($x, 0))
    }
}
for ($y = 0; $y -lt $h; $y++) {
    $pLeft = $src.GetPixel(0, $y)
    if ($pLeft.R -ge 248 -and $pLeft.G -ge 248 -and $pLeft.B -ge 248) {
        $isBg[0, $y] = $true
        $queue.Enqueue([System.Drawing.Point]::new(0, $y))
    }
    $pRight = $src.GetPixel($w - 1, $y)
    if ($pRight.R -ge 248 -and $pRight.G -ge 248 -and $pRight.B -ge 248) {
        $isBg[$w - 1, $y] = $true
        $queue.Enqueue([System.Drawing.Point]::new($w - 1, $y))
    }
}

$dx = @(1, -1, 0, 0)
$dy = @(0, 0, 1, -1)

while ($queue.Count -gt 0) {
    $pt = $queue.Dequeue()
    [int]$cx = $pt.X
    [int]$cy = $pt.Y

    for ($i = 0; $i -lt 4; $i++) {
        [int]$nx = $cx + $dx[$i]
        [int]$ny = $cy + $dy[$i]

        if ($nx -ge 0 -and $nx -lt $w -and $ny -ge 0 -and $ny -lt $h) {
            if (-not $isBg[$nx, $ny]) {
                $p = $src.GetPixel($nx, $ny)
                if ($p.R -ge 250 -and $p.G -ge 250 -and $p.B -ge 250) {
                    $isBg[$nx, $ny] = $true
                    $queue.Enqueue([System.Drawing.Point]::new($nx, $ny))
                }
            }
        }
    }
}

for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
        if ($isBg[$x, $y]) {
            $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 255, 255, 255))
        } else {
            $p = $src.GetPixel($x, $y)
            $diff = (255 - $p.R) + (255 - $p.G) + (255 - $p.B)
            
            [int]$alpha = 255
            if ($diff -lt 25) {
                $alpha = [int]($diff / 25.0 * 255)
            }
            if ($alpha -gt 255) { $alpha = 255 }
            if ($alpha -lt 0) { $alpha = 0 }
            
            # Feather bottom 40px
            if ($y -gt ($h - 40)) {
                $fade = ($h - $y) / 40.0
                $alpha = [int]($alpha * $fade)
            }
            
            $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $p.R, $p.G, $p.B))
        }
    }
}

$dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$src.Dispose()
$dst.Dispose()
Write-Output "Successfully saved $outPath"
