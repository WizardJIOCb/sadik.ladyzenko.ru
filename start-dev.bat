@echo off
chcp 65001 >nul
title sadik.ladyzenko.ru — dev

echo ========================================
echo  sadik.ladyzenko.ru — запуск dev-среды
echo ========================================
echo.

:: 1. Запуск PostgreSQL
echo [1/4] Запуск PostgreSQL (Docker)...
docker compose up -d
if errorlevel 1 (
    echo ОШИБКА: не удалось запустить Docker. Убедитесь, что Docker Desktop запущен.
    pause
    exit /b 1
)

:: 2. Ожидание готовности БД
echo [2/4] Ожидание готовности базы данных...
:wait_pg
docker compose exec -T postgres pg_isready -U sadik >nul 2>&1
if errorlevel 1 (
    timeout /t 2 /nobreak >nul
    goto wait_pg
)
echo        PostgreSQL готов.
echo.

:: 3. Миграции и сид
echo [3/4] Применение миграций и сида...
call npm run db:migrate
if errorlevel 1 (
    echo ПРЕДУПРЕЖДЕНИЕ: миграции не применились. Возможно, таблицы уже существуют.
)
call npm run db:seed
if errorlevel 1 (
    echo ПРЕДУПРЕЖДЕНИЕ: сид не применился. Возможно, данные уже загружены.
)
echo.

:: 4. Запуск dev-серверов
echo [4/4] Запуск серверов (Fastify + Vite)...
echo        API:    http://localhost:3001
echo        Client: http://localhost:5173
echo.
echo        Для остановки: stop-dev.bat или Ctrl+C
echo ========================================
echo.

npm run dev
