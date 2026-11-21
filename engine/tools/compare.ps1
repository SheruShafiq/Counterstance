param(
  [string]$images,            # pictures of the same moment, separated by commas
  [string]$labels,            # one label per picture, separated by |
  [string]$crop = '0,0,400,300',   # x,y,width,height of the region to compare (in the pictures' pixels)
  [int]$zoom = 2,             # magnified with nearest-neighbour, so single pixels (and jaggies) stay visible
  [string]$out = "$PSScriptRoot\compare.png"
)
# Lays the same region of several pictures side by side, magnified and labelled: how the engine shows a difference in picture
# quality (anti-aliasing, upscaling) at a glance. Plain strings, so it works the same through powershell -File.
Add-Type -AssemblyName System.Drawing
# new names: a parameter keeps its [string] type, so a list assigned back to it would turn into one string again
$imgs = $images -split ','
$labs = $labels -split '\|'
$x, $y, $w, $h = $crop -split ',' | ForEach-Object { [int]$_ }
$cw = $w * $zoom; $ch = $h * $zoom; $pad = 8; $label = 34
$strip = New-Object System.Drawing.Bitmap (($cw + $pad) * $imgs.Count + $pad), ($ch + $label + 2 * $pad)
$g = [System.Drawing.Graphics]::FromImage($strip)
$g.Clear([System.Drawing.Color]::FromArgb(16, 18, 24))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$font = New-Object System.Drawing.Font 'Segoe UI', 14, ([System.Drawing.FontStyle]::Bold)
for ($i = 0; $i -lt $imgs.Count; $i++) {
  $src = [System.Drawing.Image]::FromFile((Resolve-Path $imgs[$i]).Path)
  $dx = $pad + $i * ($cw + $pad)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle $dx, ($pad + $label), $cw, $ch), (New-Object System.Drawing.Rectangle $x, $y, $w, $h), [System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawString($labs[$i], $font, [System.Drawing.Brushes]::White, $dx, $pad)
  $src.Dispose()
}
$strip.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
"$($strip.Width)x$($strip.Height) -> $out"
