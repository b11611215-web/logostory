@echo off
rem Logostory: double-click to start the game
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\server.ps1"
