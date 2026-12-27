# IntelliLearn AI - One-Command Local Launcher (Windows PowerShell)
# Usage: .\start-intellilearn.ps1
# Never stores or prints your MySQL password or API keys.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "=== IntelliLearn AI Launcher ===" -ForegroundColor Cyan

# 1. Verify MySQL84 service is running
$mysql = Get-Service -Name "MySQL84" -ErrorAction SilentlyContinue
if ($null -eq $mysql) {
    Write-Host "[WARN] MySQL84 service not found. Make sure MySQL is running on port 3306." -ForegroundColor Yellow
} elseif ($mysql.Status -ne "Running") {
    Write-Host "[INFO] Starting MySQL84 service..." -ForegroundColor Yellow
    Start-Service -Name "MySQL84"
} else {
    Write-Host "[OK] MySQL84 is running." -ForegroundColor Green
}

# 2. Prompt securely for MySQL password (kept only in the Spring Boot child window)
$sec = Read-Host "Enter MySQL root password" -AsSecureString
$dbPassword = [System.Net.NetworkCredential]::new('', $sec).Password

# 3. Start FastAPI AI Service (:8000)
$aiCmd = "Set-Location '$Root\ai-service'; `$Host.UI.RawUI.WindowTitle = 'IntelliLearn - FastAPI (:8000)'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host localhost --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $aiCmd

# 4. Start Spring Boot Backend (:8080) using process-scoped env var
$env:DB_PASSWORD = $dbPassword
$beCmd = "Set-Location '$Root\backend'; `$Host.UI.RawUI.WindowTitle = 'IntelliLearn - Spring Boot (:8080)'; .\mvnw.cmd spring-boot:run"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $beCmd
Remove-Variable dbPassword, sec -ErrorAction SilentlyContinue
Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue

# 5. Start React Vite Frontend (:5173)
$feCmd = "Set-Location '$Root\frontend'; `$Host.UI.RawUI.WindowTitle = 'IntelliLearn - Frontend (:5173)'; npm.cmd run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $feCmd

Write-Host ""
Write-Host "Started all 3 services in separate windows:" -ForegroundColor Green
Write-Host "  App:         http://localhost:5173/" -ForegroundColor White
Write-Host "  Backend:     http://localhost:8080/api/v1/health" -ForegroundColor DarkGray
Write-Host "  AI Service:  http://localhost:8000/api/v1/health" -ForegroundColor DarkGray
Write-Host ""
Write-Host "Tip: Bookmark http://localhost:5173/ in your browser!" -ForegroundColor Cyan

Start-Sleep -Seconds 4
Start-Process "http://localhost:5173/"
