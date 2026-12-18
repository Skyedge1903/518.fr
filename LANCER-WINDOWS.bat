@echo off
setlocal
cd /d "%~dp0"
set "PORT=5180"
set "HOST=127.0.0.1"
set "URL=http://%HOST%:%PORT%/"

if not exist ".venv\Scripts\python.exe" (
  echo [518] Creation de l'environnement Python local...
  where py >nul 2>nul
  if not errorlevel 1 (
    py -3 -m venv .venv
  ) else (
    where python >nul 2>nul
    if errorlevel 1 (
      echo Python 3 est introuvable. Installe Python depuis https://www.python.org/downloads/
      pause
      exit /b 1
    )
    python -m venv .venv
  )
)

if not exist ".venv\Scripts\python.exe" (
  echo Impossible de creer l'environnement Python.
  pause
  exit /b 1
)

".venv\Scripts\python.exe" -c "import flask" >nul 2>nul
if errorlevel 1 (
  echo [518] Installation des dependances...
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt
  if errorlevel 1 (
    echo Echec de l'installation des dependances.
    pause
    exit /b 1
  )
)

echo.
echo [518] Demarrage du laboratoire sur %URL%
start "518 - serveur local" /min ".venv\Scripts\python.exe" main.py

powershell -NoProfile -ExecutionPolicy Bypass -Command "$url='%URL%'; $ready=$false; for($i=0;$i -lt 40;$i++){ try { $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; if($r.StatusCode -eq 200){$ready=$true;break} } catch {}; Start-Sleep -Milliseconds 500 }; if($ready){ Start-Process $url } else { Write-Host 'Le serveur ne repond pas encore. Ouvre manuellement:' $url; Read-Host 'Entree pour fermer' }"
endlocal
