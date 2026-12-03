@echo off
setlocal EnableExtensions
title WINDLAB - GB 50009-2012 Wind Load Studio
cd /d "%~dp0"

set "HOST=127.0.0.1"
set "PORT=8765"
if not "%~1"=="" set "PORT=%~1"

rem Find a working Python 3 executable (skips Windows Store stubs)
set "PY_CMD="
for %%P in (py python python3) do (
    if not defined PY_CMD (
        %%P --version >nul 2>&1
        if not errorlevel 1 set "PY_CMD=%%P"
    )
)

if not defined PY_CMD (
    echo.
    echo [ERROR] Python 3 was not found on this machine.
    echo Please install Python 3 from https://www.python.org/downloads/
    echo and run this launcher again.
    echo.
    pause
    exit /b 1
)

%PY_CMD% -c "import sys; src = open(sys.argv[1], encoding='utf-8').read().split('#__' + 'PYTHON__', 1)[1]; exec(compile(src, sys.argv[1], 'exec'))" "%~f0" "%HOST%" "%PORT%"
set "EXIT_CODE=%errorlevel%"
if not "%EXIT_CODE%"=="0" (
    echo.
    echo [ERROR] WINDLAB launcher exited with code %EXIT_CODE%.
    pause
)
endlocal & exit /b %EXIT_CODE%

#__PYTHON__
import os
import socket
import sys
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

host = sys.argv[2]
try:
    requested_port = int(sys.argv[3])
except ValueError:
    print(f"[ERROR] Invalid port: {sys.argv[3]}")
    sys.exit(1)

no_browser = os.environ.get("WINDLAB_NO_BROWSER") == "1"

# 1. Check if WINDLAB is already running on the requested port
sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
sock.settimeout(0.5)
is_busy = sock.connect_ex((host, requested_port)) == 0
sock.close()

if is_busy:
    try:
        url = f"http://{host}:{requested_port}/"
        with urllib.request.urlopen(url, timeout=1.0) as resp:
            snippet = resp.read(4096).decode("utf-8", "ignore")
        if "WINDLAB" in snippet:
            print(f"WINDLAB is already running at {url}")
            print("Opening in your browser...")
            if not no_browser:
                webbrowser.open(url)
            sys.exit(0)
    except Exception:
        pass

# 2. Bind to the requested port, or fall back to the next free port
server = None
port = requested_port
for candidate in range(requested_port, requested_port + 20):
    try:
        server = ThreadingHTTPServer((host, candidate), SimpleHTTPRequestHandler)
        port = candidate
        break
    except OSError:
        continue

if server is None:
    print(f"[ERROR] Could not bind any port in {requested_port}-{requested_port + 19}.")
    sys.exit(1)

url = f"http://{host}:{port}/"
print("========================================================")
print("  WINDLAB - GB 50009-2012 Wind Load Studio")
print("========================================================")
print(f"  URL:  {url}")
print(f"  Root: {os.getcwd()}")
print()
if port != requested_port:
    print(f"  Note: Port {requested_port} was in use, switched to {port}.")
    print()
print("  Keep this window open while using WINDLAB.")
print("  Press Ctrl+C or close this window to stop the server.")
print("========================================================")
print(flush=True)

if not no_browser:
    webbrowser.open(url)

try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nWINDLAB server stopped.")
finally:
    server.server_close()
