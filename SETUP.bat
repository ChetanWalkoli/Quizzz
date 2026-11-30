@echo off
echo.
echo ╔══════════════════════════════════════════════════╗
echo ║          QUIZFORGE AI – TERMINAL EDITION         ║
echo ║          Setup Script v1.0.0                     ║
echo ╠══════════════════════════════════════════════════╣
echo ║  Installing all dependencies...                  ║
echo ╚══════════════════════════════════════════════════╝
echo.

echo [1/4] Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo [ERR] Backend install failed!
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed.
echo.

echo [2/4] Installing frontend dependencies...
cd ..\frontend
call npm install
if %errorlevel% neq 0 (
    echo [ERR] Frontend install failed!
    pause
    exit /b 1
)
echo [OK] Frontend dependencies installed.
echo.

cd ..

echo [3/4] Setup complete!
echo.
echo ╔══════════════════════════════════════════════════╗
echo ║  NEXT STEPS:                                     ║
echo ║                                                  ║
echo ║  1. Edit backend\.env with your:                 ║
echo ║     - MongoDB Atlas URI                          ║
echo ║     - OpenAI API Key                             ║
echo ║     - JWT Secret                                 ║
echo ║                                                  ║
echo ║  2. Start backend:                               ║
echo ║     cd backend ^&^& npm run dev                   ║
echo ║                                                  ║
echo ║  3. Start frontend (new terminal):               ║
echo ║     cd frontend ^&^& npm run dev                  ║
echo ║                                                  ║
echo ║  4. Open http://localhost:3000                    ║
echo ╚══════════════════════════════════════════════════╝
echo.
pause
