#Requires -Version 5.1
<#
.SYNOPSIS
    Builds the frontend and serves the app and API from http://localhost:8000.
#>

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $Root ".run"
$PidFile = Join-Path $RunDir "backend.pid"
$OutLog = Join-Path $RunDir "backend.out.log"
$ErrLog = Join-Path $RunDir "backend.err.log"
$Port = 8000

# $ErrorActionPreference does not apply to native commands, so every external
# call is checked explicitly. Without this a failed build would still "start".
function Assert-Succeeded([string]$Step) {
    if ($LASTEXITCODE -ne 0) { throw "$Step failed with exit code $LASTEXITCODE" }
}

New-Item -ItemType Directory -Force -Path $RunDir | Out-Null

if (Test-Path $PidFile) {
    $existing = (Get-Content $PidFile -Raw).Trim()
    if ($existing -and (Get-Process -Id $existing -ErrorAction SilentlyContinue)) {
        Write-Host "Prelegal is already running (PID $existing)."
        Write-Host "Run scripts\stop-windows.ps1 first."
        exit 1
    }
    Remove-Item $PidFile
}

Write-Host "==> Installing backend dependencies"
Push-Location (Join-Path $Root "backend")
try {
    uv sync
    Assert-Succeeded "uv sync"
} finally { Pop-Location }

Write-Host "==> Building the frontend (static export)"
Push-Location (Join-Path $Root "frontend")
try {
    if (-not (Test-Path "node_modules")) {
        npm install
        Assert-Succeeded "npm install"
    }
    npm run build
    Assert-Succeeded "npm run build"
} finally { Pop-Location }

Write-Host "==> Starting the server"
$process = Start-Process -FilePath "uv" `
    -ArgumentList @("run", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "$Port") `
    -WorkingDirectory (Join-Path $Root "backend") `
    -RedirectStandardOutput $OutLog -RedirectStandardError $ErrLog `
    -PassThru -WindowStyle Hidden
$process.Id | Set-Content -Path $PidFile -Encoding utf8

$deadline = (Get-Date).AddSeconds(60)
$healthy = $false
while (-not $healthy -and (Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 500
    if ($process.HasExited) { break }
    try {
        $healthy = (Invoke-WebRequest "http://localhost:$Port/api/health" `
            -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200
    } catch { }
}

if (-not $healthy) {
    # Leave nothing holding the port, or the next start cannot bind it.
    if (-not $process.HasExited) { taskkill /PID $process.Id /T /F | Out-Null }
    Remove-Item $PidFile -ErrorAction SilentlyContinue
    Write-Host "The server did not become healthy. Last lines of $ErrLog :"
    if (Test-Path $ErrLog) { Get-Content $ErrLog -Tail 20 }
    exit 1
}

Write-Host ""
Write-Host "Prelegal is running at http://localhost:$Port"
Write-Host "API docs:              http://localhost:$Port/docs"
Write-Host "Logs:                  $OutLog"
Write-Host "Stop it with:          scripts\stop-windows.ps1"
