@echo off
rem Runs the site against the LOCAL database:
rem   API  (api\NewGarasClinicalAPI)  = http://localhost:5256  = (localdb)\MSSQLLocalDB / GarasClinicalDemo
rem   Site (web)                      = http://localhost:3001  = talks to the API above
rem Restore the database first with database\restore-db.cmd (one time only).
cd /d "%~dp0"

start "Clinical API" /D "%~dp0api\NewGarasClinicalAPI" cmd /k dotnet run --launch-profile http

set VITE_API_URL=http://localhost:5256
cd /d "%~dp0web"
if not exist node_modules call npm install
call npm run dev
echo.
echo The site stopped. If you see an error above, send it to Claude.
pause
