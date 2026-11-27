@echo off
title VANTS Robotics - Apresentacao Executiva (Localhost)
cd /d "%~dp0"
echo.
echo ========================================================
echo   VANTS ROBOTICS - SERVIDOR DE APRESENTACAO LOCALHOST
echo   URL: http://localhost:8080
echo   Atalhos: Setas / Espaco | F Tela cheia | O Indice | P Notas
echo ========================================================
echo.
start "" "http://localhost:8080"
python -m http.server 8080 --bind 127.0.0.1
pause
