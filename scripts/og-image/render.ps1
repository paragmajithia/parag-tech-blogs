# Regenerates public/og-image.png (1200x630 link-preview image) from scripts/og-image/index.html.
# Needs Microsoft Edge or Google Chrome installed. Run from the repo root:
#   powershell -File scripts/og-image/render.ps1

$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$html = Join-Path $PSScriptRoot 'index.html'
$out = Join-Path $root 'public\og-image.png'

$candidates = @(
	"${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
	"$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
	"$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
)
$browser = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { throw 'Edge or Chrome not found.' }

$url = ([System.Uri]$html).AbsoluteUri
& $browser --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
	--window-size=1200,630 --virtual-time-budget=4000 "--screenshot=$out" $url | Out-Null
Write-Host "Wrote $out"
