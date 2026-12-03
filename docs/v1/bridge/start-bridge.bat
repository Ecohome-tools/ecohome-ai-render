@echo off
chcp 65001 >nul
title Ecohome AI Render - Cau noi
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Chua cai Node.js. Hay cai tu https://nodejs.org roi chay lai.
  pause
  exit /b 1
)
node ecohome-bridge.js
pause
