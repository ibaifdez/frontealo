@echo off
title FRONTEALO
cd /d "%~dp0"
start "" http://localhost:5173
node servidor.mjs
if errorlevel 1 timeout /t 4
