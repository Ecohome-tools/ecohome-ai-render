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
rem Tu lay ban cau noi moi nhat tu trang cua Ecohome. Khong co mang thi dung ban dang co.
echo Dang kiem tra ban cau noi moi...
curl -fsSL --max-time 20 -o ecohome-bridge.new.js https://ecohome-tools.github.io/ecohome-ai-render/bridge/ecohome-bridge.js >nul 2>nul
if exist ecohome-bridge.new.js (
  findstr /c:"Ecohome AI Render - cau noi" ecohome-bridge.new.js >nul 2>nul && node --check ecohome-bridge.new.js >nul 2>nul && move /y ecohome-bridge.new.js ecohome-bridge.js >nul
  if exist ecohome-bridge.new.js del ecohome-bridge.new.js
)
node ecohome-bridge.js
pause
