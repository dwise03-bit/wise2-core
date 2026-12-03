# WISE² office workstation bootstrap for Windows 10/11.
# Run from an elevated PowerShell window. Tailscale enrollment remains interactive.
[CmdletBinding()]
param([string]$DeviceRole = 'Workstation')
$ErrorActionPreference = 'Stop'

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Open PowerShell as Administrator and run this script again.'
}
if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  throw 'WinGet is unavailable. Update App Installer from Microsoft Store, then rerun.'
}

$root = 'C:\WISE2'
$folders = 'Clips','Projects','Exports','Assets','Logs','Tools','Workspace'
New-Item -ItemType Directory -Force -Path $root | Out-Null
foreach ($folder in $folders) { New-Item -ItemType Directory -Force -Path (Join-Path $root $folder) | Out-Null }

$packages = @(
  'Tailscale.Tailscale',
  'Git.Git',
  'Microsoft.VisualStudioCode',
  'Gyan.FFmpeg.Shared',
  'OBSProject.OBSStudio',
  '7zip.7zip',
  'Google.Chrome'
)
winget source update
if ($LASTEXITCODE -ne 0) { throw "WinGet source update failed with exit code $LASTEXITCODE." }
$required = @('Tailscale.Tailscale', 'Git.Git', 'Gyan.FFmpeg.Shared')
foreach ($id in $packages) {
  Write-Host "Installing $id ..."
  winget install --id $id --exact --source winget --accept-source-agreements --accept-package-agreements --disable-interactivity
  if ($LASTEXITCODE -ne 0) {
    if ($id -in $required) { throw "Required package $id failed with exit code $LASTEXITCODE. Fix that package, then rerun." }
    Write-Warning "Optional package $id failed with exit code $LASTEXITCODE. Rerun later to retry it."
  }
}

$links = @{
  'WISE2 Home.url' = 'https://wise2.net/'
  'WISE2 Trading.url' = 'https://wise2.net/trading'
  'WISE2 AI.url' = 'https://ai.wise2.net/'
  'WISE2 Defense.url' = 'https://defense.wise2.net/'
}
$desktop = [Environment]::GetFolderPath('CommonDesktopDirectory')
foreach ($entry in $links.GetEnumerator()) {
  Set-Content -Path (Join-Path $desktop $entry.Key) -Value "[InternetShortcut]`r`nURL=$($entry.Value)`r`n" -Encoding ASCII
}

$gpu = Get-CimInstance Win32_VideoController | Where-Object { $_.Name -match 'NVIDIA' } | Select-Object -ExpandProperty Name
$report = [ordered]@{
  DeviceName = $env:COMPUTERNAME
  DeviceRole = $DeviceRole
  OS = (Get-CimInstance Win32_OperatingSystem).Caption
  CPU = (Get-CimInstance Win32_Processor | Select-Object -First 1 -ExpandProperty Name)
  RAM_GB = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1)
  GPU = @($gpu)
  GeneratedAt = (Get-Date).ToString('o')
  TailnetEnrollment = 'Pending user sign-in in Tailscale app'
}
$report | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $root 'Logs\device-inventory.json') -Encoding UTF8
Write-Host "`nWISE² workstation bootstrap finished. Inventory: $root\Logs\device-inventory.json"
Write-Host 'Next: open Tailscale from the system tray and sign in with the authorized WISE² account.'
Write-Host 'Then verify: nvidia-smi; ffmpeg -hide_banner -encoders | findstr /i "h264_nvenc hevc_nvenc"'
