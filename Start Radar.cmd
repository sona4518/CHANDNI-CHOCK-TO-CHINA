@echo off
cd /d "%~dp0"
if not exist node_modules\cheerio call npm.cmd ci
start "" "http://127.0.0.1:4187/"
node server.mjs
pause