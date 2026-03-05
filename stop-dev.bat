@echo off
chcp 65001 >nul
title sadik.ladyzenko.ru — остановка

echo ========================================
echo  sadik.ladyzenko.ru — остановка dev-среды
echo ========================================
echo.

:: 1. Остановка Node-процессов (Fastify + Vite)
echo [1/2] Остановка Node.js процессов...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
echo        Node-процессы остановлены.
echo.

:: 2. Остановка PostgreSQL
echo [2/2] Остановка PostgreSQL (Docker)...
docker compose down
if errorlevel 1 (
    echo ПРЕДУПРЕЖДЕНИЕ: Docker Compose не смог остановить контейнеры.
) else (
    echo        PostgreSQL остановлен.
)
echo.

echo ========================================
echo  Все сервисы остановлены.
echo ========================================
pause
