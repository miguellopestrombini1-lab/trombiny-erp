@echo off
title Trombiny ERP - Auto Start & Sync
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo  TROMBINY OS - INICIANDO SISTEMA E SINCRONIZANDO
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo.

cd /d "%~dp0"

echo [1/4] Verificando atualizacoes no GitHub...
git pull origin main

echo.
echo [2/4] Verificando dependencias...
call npm install --no-audit --no-fund

echo.
echo [3/4] Iniciando servidor local...
start /b npm run dev

echo.
echo [4/4] Abrindo o navegador...
timeout /t 3 >nul
start http://localhost:5173

echo.
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo  SISTEMA PRONTO!
echo  Mantenha esta janela aberta para o site funcionar.
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
pause
