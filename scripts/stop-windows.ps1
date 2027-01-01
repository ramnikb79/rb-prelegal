#Requires -Version 5.1
<#
.SYNOPSIS
    Stops the Prelegal server started by start-windows.ps1.
#>

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$PidFile = Join-Path $Root ".run\backend.pid"

if (-not (Test-Path $PidFile)) {
    Write-Host "Prelegal is not running (no .run\backend.pid)."
    exit 0
}

$serverPid = (Get-Content $PidFile -Raw).Trim()
$process = Get-Process -Id $serverPid -ErrorAction SilentlyContinue

if ($null -eq $process) {
    Write-Host "No process with PID $serverPid; clearing the stale pid file."
} else {
    # `uv run` spawns uvicorn as a child process. Killing only the parent would
    # leave uvicorn holding port 8000, so /T kills the whole tree.
    taskkill /PID $serverPid /T /F | Out-Null
    $process.WaitForExit(10000) | Out-Null
    Write-Host "Stopped Prelegal (PID $serverPid)."
}

Remove-Item $PidFile
