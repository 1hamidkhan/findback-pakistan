@echo off
setlocal
cd /d %~dp0
echo ============================================================
echo  FindBack Pakistan - Windows Setup (one time)
echo ============================================================
echo  Tip: Project ko D drive par rakho, maslan D:\FindBack-Pakistan
echo  Ye script jahan bhi hai wahi se chalegi (D ya C, dono theek).
echo  Python/Node/PostgreSQL installers default C par jate hain,
echo  project D par rakhna bilkul theek hai.
echo.

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Python nahi mila. python.org se Python 3.12 install karo
  echo         aur install ke waqt "Add python.exe to PATH" tick karo.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js nahi mila. nodejs.org se LTS install karo.
  pause
  exit /b 1
)
where psql >nul 2>nul
if errorlevel 1 (
  echo psql PATH me nahi mila, PostgreSQL folder dhoondh raha hun...
  for /d %%D in ("C:\Program Files\PostgreSQL\*" "D:\Program Files\PostgreSQL\*" "D:\PostgreSQL\*") do (
    if exist "%%D\bin\psql.exe" set "PATH=%%D\bin;%PATH%"
  )
)
where psql >nul 2>nul
if errorlevel 1 (
  echo [ERROR] psql nahi mila. PostgreSQL install karo postgresql.org se.
  echo         Phir apne PostgreSQL bin folder ko PATH me add karo,
  echo         maslan D:\Program Files\PostgreSQL\19\bin
  pause
  exit /b 1
)
echo Tools mil gaye: Python, Node, PostgreSQL.
echo.

rem Python 3.12 prefer karo: project ke packages ke ready-made wheels
rem 3.12/3.13 ke liye hain. Python 3.14 par kuch packages source se
rem build hote hain jo Device Guard policy rok sakti hai.
set PYCMD=python
py -3.12 --version >nul 2>nul
if not errorlevel 1 set PYCMD=py -3.12
if "%PYCMD%"=="python" (
  py -3.13 --version >nul 2>nul
  if not errorlevel 1 set PYCMD=py -3.13
)
for /f %%V in ('%PYCMD% -c "import sys;print(str(sys.version_info[0])+'.'+str(sys.version_info[1]))"') do set PYVER=%%V
echo Python use ho raha hai: %PYCMD% (version %PYVER%)
if "%PYVER%"=="3.14" (
  echo [WARNING] Python 3.14 par kuch packages build honge aur fail ho sakte hain.
  echo           Behtar hai python.org se Python 3.12 install karke script dobara chalao.
)
echo.

set /p DBPASS=Database user "findback" ke liye password likho (yaad rakhna): 
if "%DBPASS%"=="" set DBPASS=change-me
echo.
echo Database bana raha hun. PostgreSQL ka postgres password manga jayega...
psql -U postgres -c "CREATE USER findback WITH PASSWORD '%DBPASS%';"
psql -U postgres -c "ALTER USER findback WITH PASSWORD '%DBPASS%';"
psql -U postgres -c "CREATE DATABASE findback OWNER findback;"
echo Database step complete. Agar upar "already exists" aaya to bhi theek hai.
echo Agar "password authentication failed" aaya to postgres password ghalat tha:
echo script band karke dobara chalao aur sahi password do.
echo.

cd backend
set VENVVER=
if exist .venv\Scripts\python.exe for /f %%V in ('.venv\Scripts\python.exe -c "import sys;print(str(sys.version_info[0])+'.'+str(sys.version_info[1]))" 2^>nul') do set VENVVER=%%V
if exist .venv if not "%VENVVER%"=="%PYVER%" echo Purana environment Python %VENVVER% ka hai, %PYVER% ke liye dobara bana raha hun...
if exist .venv if not "%VENVVER%"=="%PYVER%" rmdir /s /q .venv
if not exist .venv (
  echo Python environment bana raha hun...
  %PYCMD% -m venv .venv
)
call .venv\Scripts\activate.bat
echo Backend packages install ho rahe hain, thoda time lagega...
python -m pip install --upgrade pip >nul 2>nul
python -m pip install -r requirements.txt
if errorlevel 1 (
  echo [ERROR] pip install fail hua. Internet check karo aur dobara chalao.
  pause
  exit /b 1
)

echo Settings file backend\.env check kar raha hun...
python scripts\generate_env.py "%DBPASS%"

echo Database tables bana raha hun...
python -m alembic upgrade head
if errorlevel 1 (
  echo [ERROR] Migration fail hui. Upar wala error parho:
  echo   - password authentication failed = Step 2 wala password .env me sahi karo
  echo   - database does not exist = PostgreSQL me database dobara banao
  pause
  exit /b 1
)

echo.
echo Admin account banao:
set /p ADMINEMAIL=Admin email (maslan admin@example.com): 
set /p ADMINNAME=Apka naam: 
set /p ADMINPASS=Admin password (strong rakho, yaad rakhna): 
python scripts\create_admin.py --email "%ADMINEMAIL%" --name "%ADMINNAME%" --password "%ADMINPASS%"

cd ..\frontend
if not exist .env (
  > .env echo VITE_API_URL=http://localhost:8000
)
echo Frontend packages install ho rahe hain...
call npm install
if errorlevel 1 (
  echo [ERROR] npm install fail hua. Internet check karo aur dobara chalao.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo  SETUP COMPLETE!
echo  Ab START_FINDBACK.bat double-click karo, phir browser me
echo  http://localhost:5173 kholo aur admin se login karo.
echo ============================================================
pause
