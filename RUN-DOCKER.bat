@echo off
title TurfBook Docker test
cd /d "%~dp0"
rem Runs TurfBook in Docker on port 3001 and writes what happens to docker-log.txt
rem This file must not be called docker.bat, or "docker" would run this file again.
set APP_PORT=3001
echo Starting Docker test... > docker-log.txt

docker.exe info >nul 2>&1
if not errorlevel 1 goto ready
echo Starting Docker Desktop, please wait...
if exist "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe" start "" "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
for /l %%i in (1,1,60) do (
  timeout /t 5 >nul
  docker.exe info >nul 2>&1 && goto ready
)
echo Docker Desktop did not start >> docker-log.txt
goto failed

:ready
echo Docker is running >> docker-log.txt
echo Building and starting. The first time takes several minutes...
docker.exe compose up --build -d >> docker-log.txt 2>&1
if errorlevel 1 goto failed
timeout /t 15 >nul
docker.exe compose exec -T app node scripts/seed.ts >> docker-log.txt 2>&1
docker.exe compose ps >> docker-log.txt 2>&1
curl -s http://localhost:3001/api/grounds >> docker-log.txt 2>&1
echo. >> docker-log.txt
echo DONE >> docker-log.txt
echo TurfBook in Docker: http://localhost:3001   (stop it with: docker compose down)
goto end

:failed
echo FAILED >> docker-log.txt
echo Something went wrong. See docker-log.txt.

:end
pause
