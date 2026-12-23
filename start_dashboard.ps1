# Launches both the FastAPI simulation backend and the Vite React dashboard.
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting FastAPI backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$backend = Start-Process -FilePath "python" `
    -ArgumentList "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $Root -PassThru

Start-Sleep -Seconds 2

Write-Host "Starting Vite React frontend on http://localhost:5173 ..." -ForegroundColor Cyan
$frontendDir = Join-Path $Root "frontend"
$frontend = Start-Process -FilePath "node" `
    -ArgumentList "./node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173" `
    -WorkingDirectory $frontendDir -PassThru

Write-Host ""
Write-Host "Dashboard ready: http://127.0.0.1:5173" -ForegroundColor Green
Write-Host "API Docs ready:  http://127.0.0.1:8000/docs" -ForegroundColor Green
Write-Host "Press Ctrl+C or close this window, then stop PIDs $($backend.Id) and $($frontend.Id) if needed."
