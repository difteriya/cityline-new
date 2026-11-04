$ErrorActionPreference = 'Stop'
$siteRoot = Split-Path $PSScriptRoot -Parent
$destination = Join-Path $siteRoot 'public/original'
$reference = Join-Path $siteRoot '.cache/reference'
New-Item -ItemType Directory -Force -Path $destination,$reference | Out-Null
$assets = @{
  'slide-1.jpeg'='https://cityline.az/wp-content/uploads/2026/06/02.jpg-scaled.jpeg'
  'slide-2.jpeg'='https://cityline.az/wp-content/uploads/2026/10/cityline-yeniii.jpg.jpeg'
  'slide-3.jpeg'='https://cityline.az/wp-content/uploads/2026/10/yeni-olcu-copy.jpg.jpeg'
  'slide-4.jpeg'='https://cityline.az/wp-content/uploads/2026/10/yeni-olcu-1-.jpg.jpeg'
  'pricing-2.webp'='https://cityline.az/wp-content/uploads/2024/03/pricing-2.webp'
  'pricing-3.webp'='https://cityline.az/wp-content/uploads/2024/03/pricing-3.webp'
  'services-shape.webp'='https://cityline.az/wp-content/uploads/2024/03/services-shape.png.webp'
  'marquee-shape.webp'='https://cityline.az/wp-content/uploads/2024/03/shape-15.png.webp'
  'features.webp'='https://cityline.az/wp-content/uploads/2026/07/photo-1.png.webp'
  'iptv.webp'='https://cityline.az/wp-content/uploads/2026/07/1-1-2.png.webp'
  'iptv-small.webp'='https://cityline.az/wp-content/uploads/2024/03/our-content-3.webp'
  'iptv-shape.webp'='https://cityline.az/wp-content/uploads/2024/03/shape-7.png.webp'
  'iptv-shape-2.webp'='https://cityline.az/wp-content/uploads/2024/03/shape-17.png.webp'
  'iptv-shape-3.webp'='https://cityline.az/wp-content/uploads/2024/03/shape-18.png.webp'
}
$records = @()
foreach($asset in $assets.GetEnumerator()) {
  $target = Join-Path $destination $asset.Key
  Invoke-WebRequest -Uri $asset.Value -OutFile $target -TimeoutSec 45
  $records += @{file="public/original/$($asset.Key)";url=$asset.Value;sha256=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLower();fetchedAt=[DateTime]::UtcNow.ToString('o')}
}
$fontBase='https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/'
$fontPath=Join-Path $siteRoot 'public/fonts/SpaceGrotesk-variable.ttf'
Invoke-WebRequest -Uri ($fontBase+'SpaceGrotesk%5Bwght%5D.ttf') -OutFile $fontPath -TimeoutSec 45
Invoke-WebRequest -Uri ($fontBase+'OFL.txt') -OutFile (Join-Path $siteRoot 'public/fonts/SpaceGrotesk-OFL.txt') -TimeoutSec 45
$records += @{file='public/fonts/SpaceGrotesk-variable.ttf';url=$fontBase+'SpaceGrotesk%5Bwght%5D.ttf';sha256=(Get-FileHash -LiteralPath $fontPath -Algorithm SHA256).Hash.ToLower();license='SIL-OFL-1.1';fetchedAt=[DateTime]::UtcNow.ToString('o')}
foreach($item in @(@{name='home.css';url='https://cityline.az/wp-content/uploads/elementor/css/post-135.css'},@{name='theme.css';url='https://cityline.az/wp-content/themes/norflo/assets/css/norflo-main-style.css'},@{name='child.css';url='https://cityline.az/wp-content/themes/norflo-child/style.css'})) {
  Invoke-WebRequest -Uri $item.url -OutFile (Join-Path $reference $item.name) -TimeoutSec 45
}
$records | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $siteRoot 'sources/home-design-assets.json') -Encoding utf8
Write-Output "Downloaded $($records.Count) original media/font assets. TLS validation retained."
