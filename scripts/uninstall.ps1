# Remove KittenVoice's agent hooks, CLI shim and PATH entry. -Purge also deletes settings and the engine env.
param([switch]$Purge)
$Root = Split-Path -Parent $PSScriptRoot
& node (Join-Path $Root 'cli\kittenvoice.mjs') quit 2>$null
& node (Join-Path $Root 'cli\kittenvoice.mjs') uninstall-hooks
$bin = Join-Path $env:USERPROFILE '.kittenvoice\bin'
Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $bin 'kittenvoice.cmd')
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
[Environment]::SetEnvironmentVariable('Path', (($userPath -split ';' | Where-Object { $_ -and $_ -ne $bin }) -join ';'), 'User')
if ($Purge) {
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue (Join-Path $env:USERPROFILE '.kittenvoice'), (Join-Path $Root 'engine\.venv'), (Join-Path $Root 'node_modules')
}
Write-Host 'KittenVoice uninstalled. Delete this folder to remove it completely.'
