@echo off
title TurfBook
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 goto getnode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)"
if not errorlevel 1 goto nodeready

:getnode
echo TurfBook needs Node.js 22.18 or newer.
set "ANSWER="
set /p "ANSWER=Install Node.js now using winget? (Y/N) "
if /i not "%ANSWER%"=="Y" goto nonode
winget install -e --id OpenJS.NodeJS.LTS
set "PATH=%ProgramFiles%\nodejs;%PATH%"
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)"
if errorlevel 1 goto nonode

:nodeready

rem ---- MongoDB ----
netstat -an | findstr /R /C:":27017 .*LISTENING" >nul
if not errorlevel 1 goto dbready
call :findmongod
if defined MONGOD goto startdb
echo MongoDB is not installed on this computer.
set "ANSWER="
set /p "ANSWER=Install MongoDB Server now using winget? (Y/N) "
if /i not "%ANSWER%"=="Y" goto nomongo
winget install -e --id MongoDB.Server
netstat -an | findstr /R /C:":27017 .*LISTENING" >nul
if not errorlevel 1 goto dbready
call :findmongod
if not defined MONGOD goto nomongo

:startdb
if not exist mongo-data mkdir mongo-data
start "MongoDB - keep open" /min "%MONGOD%" --dbpath "%~dp0mongo-data" --bind_ip 127.0.0.1 --port 27017
timeout /t 6 >nul

:dbready
if not exist .env.local copy .env.example .env.local >nul

if exist .installed goto seed
echo Installing packages. The first time takes a few minutes...
call npm install
if errorlevel 1 goto failed
echo ok> .installed

:seed
if exist .seeded goto run
call npm run seed
if errorlevel 1 goto failed
echo ok> .seeded

:run
start "TurfBook log server - keep open" cmd /k npm run logs
start "" /min cmd /c "timeout /t 12 >nul & start http://localhost:3000"
echo.
echo TurfBook is starting at http://localhost:3000
echo Keep this window open. Press Ctrl+C to stop.
call npm run dev
pause
exit /b

:findmongod
set "MONGOD="
for /d %%V in ("%ProgramFiles%\MongoDB\Server\*") do if exist "%%V\bin\mongod.exe" set "MONGOD=%%V\bin\mongod.exe"
exit /b

:nonode
echo Please install Node.js 24 from https://nodejs.org and run this again.
pause
exit /b 1

:nomongo
echo MongoDB is needed. Install "MongoDB Community Server" from mongodb.com and run this again.
pause
exit /b 1

:failed
echo Something went wrong. Take a screenshot of this window and send it to Claude.
pause
exit /b 1
