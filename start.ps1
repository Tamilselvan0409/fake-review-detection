# Launch ReviewShield AI Backend + Frontend
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

Write-Host "Starting ReviewShield AI FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$backendProc = Start-Process -FilePath (Join-Path $backendDir ".venv\Scripts\python.exe") -ArgumentList "run.py" -WorkingDirectory $backendDir -PassThru

Write-Host "Starting ReviewShield AI Vite Frontend on http://localhost:5173 ..." -ForegroundColor Green
$frontendProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev" -WorkingDirectory $frontendDir -PassThru

Write-Host "Both servers started. Press Enter to stop both processes..." -ForegroundColor Yellow
Read-Host | Out-Null

Stop-Process -Id $backendProc.Id -ErrorAction SilentlyContinue
Stop-Process -Id $frontendProc.Id -ErrorAction SilentlyContinue
