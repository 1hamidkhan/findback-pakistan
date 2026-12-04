@echo off
cd /d %~dp0
echo FindBack Pakistan start ho raha hai...
echo Backend aur frontend ki windows khulengi. Unhe band mat karna.
echo Band karne ke liye dono windows me Ctrl+C dabao.
echo.

start "FindBack Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
start "FindBack Frontend" cmd /k "cd /d %~dp0frontend && npm.cmd run dev -- --host 127.0.0.1 --port 5173"

echo Browser khul raha hai, 5 second ruko...
timeout /t 5 /nobreak >nul
start http://127.0.0.1:5173
echo.
echo Agar page par data na aaye to backend window dekho:
echo http://127.0.0.1:8000/api/health khol kar "ok" check karo.
pause
