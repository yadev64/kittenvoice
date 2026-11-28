# KittenVoice installer for Windows. Idempotent, no admin rights.
#   powershell -ExecutionPolicy Bypass -File scripts\install.ps1 [-NoHooks] [-NoStart]
param([switch]$NoHooks, [switch]$NoStart)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

function Say($m) { Write-Host "> $m" -ForegroundColor Cyan }
function Fail($m) { Write-Host "x $m" -ForegroundColor Red; exit 1 }

# 1. Node.js 18+
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Fail 'Node.js 18+ is required (https://nodejs.org). Install it, then re-run this script.' }
$major = [int](& node -p "process.versions.node.split('.')[0]")
if ($major -lt 18) { Fail "Node.js 18+ is required (found $(node -v))." }
Say "Node $(node -v)"

# 2. uv
$uv = (Get-Command uv -ErrorAction SilentlyContinue).Source
if (-not $uv) {
  $uv = Join-Path $env:USERPROFILE '.local\bin\uv.exe'
  if (-not (Test-Path $uv)) {
    Say 'Installing uv (Python package manager)'
    $env:UV_NO_MODIFY_PATH = '1'
    powershell -ExecutionPolicy Bypass -c "irm https://astral.sh/uv/install.ps1 | iex"
  }
  if (-not (Test-Path $uv)) { Fail 'uv install failed.' }
}
Say (& $uv --version)

# 3. App dependencies
Say 'Installing app dependencies (npm)'
Push-Location $Root
if (Test-Path package-lock.json) { npm ci --no-audit --no-fund --loglevel=error } else { npm install --no-audit --no-fund --loglevel=error }
if ($LASTEXITCODE -ne 0) { Fail 'npm install failed.' }
Pop-Location

# 4. Speech engine
Say 'Setting up the speech engine (first run downloads ~1 GB of Python packages)'
& $uv sync --project (Join-Path $Root 'engine') --frozen --quiet
if ($LASTEXITCODE -ne 0) { & $uv sync --project (Join-Path $Root 'engine') --quiet }

# 5. Warm the default model
Say 'Downloading the default voice model (KittenML/kitten-tts-2-nano)'
Push-Location (Join-Path $Root 'engine')
& $uv run --project . python -m kittenvoice_engine.smoke *> $null
if ($LASTEXITCODE -eq 0) { Say 'Voice model ready' } else { Say 'Model warm-up skipped (it will download on first launch)' }
Pop-Location

# 6. CLI shim on the user PATH
$bin = Join-Path $env:USERPROFILE '.kittenvoice\bin'
New-Item -ItemType Directory -Force -Path $bin | Out-Null
Set-Content -Path (Join-Path $bin 'kittenvoice.cmd') -Encoding ASCII -Value "@echo off`r`n`"$node`" `"$Root\cli\kittenvoice.mjs`" %*"
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (-not ($userPath -split ';' | Where-Object { $_ -eq $bin })) {
  [Environment]::SetEnvironmentVariable('Path', ($userPath.TrimEnd(';') + ';' + $bin), 'User')
  Say "Added $bin to your PATH (open a new terminal to use 'kittenvoice')."
}
$env:Path += ";$bin"

# 7. Agent integrations
if (-not $NoHooks) { Say 'Connecting coding agents'; & $node (Join-Path $Root 'cli\kittenvoice.mjs') install-hooks }

# 8. Launch
if (-not $NoStart) { Say 'Launching KittenVoice'; & $node (Join-Path $Root 'cli\kittenvoice.mjs') start }

Write-Host "`nKittenVoice is installed. Try: kittenvoice say `"Hello there`"" -ForegroundColor Green
