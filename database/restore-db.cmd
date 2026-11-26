@echo off
rem Double-click to restore GarasClinicalDemo.bak into (localdb)\MSSQLLocalDB.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0restore-db.ps1" %*
echo.
pause
