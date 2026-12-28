@echo off
cd /d "%~dp0backend"
if not exist .venv\Scripts\python.exe (
 python -m venv .venv || goto fail
)
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
echo Open http://127.0.0.1:8000
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
:fail
pause
