@echo off
cd /d "%~dp0backend"
if not exist .venv\Scripts\python.exe (
 python -m venv .venv || goto fail
)
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
.venv\Scripts\python.exe -m pip install --only-binary=:all: --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu llama-cpp-python==0.3.38 || goto fail
.venv\Scripts\python.exe setup_model.py || goto fail
set "SENTRIX_GGUF=%CD%\.local\Qwen2.5-0.5B-Instruct.gguf"
echo Open http://127.0.0.1:8000
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
:fail
pause
