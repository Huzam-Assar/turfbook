@echo off
cd /d "%~dp0"
echo This DELETES all users, grounds, bookings and reviews, and loads fresh demo data.
echo MongoDB must be running (start START.bat first).
set "ANSWER="
set /p "ANSWER=Continue? (Y/N) "
if /i not "%ANSWER%"=="Y" exit /b
call npm run seed
pause
