@echo off
REM Double-click this file to start the game. Works even if you don't know coding.
REM To stop: close this window, or press Ctrl+C then Y.
REM
REM Windows twin of RUN-GAME.command (macOS). Keep the two in step.

REM Go to the folder this script lives in. /d also switches drive, so the game
REM still starts when it is run from a USB stick or a D: drive.
cd /d "%~dp0"
if errorlevel 1 (
  echo ERROR: could not find the game folder. Ask the dev team.
  pause
  exit /b 1
)

echo ==================================================
echo   LOOKSMAXXING EAGLE - starting up, please wait...
echo ==================================================
echo.

REM Check Node.js is installed.
where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed on this computer.
  echo Install it from https://nodejs.org  ^(pick the LTS version^),
  echo then run this file again.
  pause
  exit /b 1
)

REM Check pnpm, install it once if missing.
REM `call` matters: npm and pnpm are .cmd shims on Windows, and running one
REM without `call` hands control over and never comes back -- the rest of this
REM script would silently never run.
where pnpm >nul 2>nul
if errorlevel 1 (
  echo First-time setup: installing pnpm ^(only happens once^)...
  call npm install -g pnpm >nul 2>nul
  where pnpm >nul 2>nul
  if errorlevel 1 (
    echo.
    echo ERROR: could not set up pnpm. Two common reasons:
    echo   1^) Windows has not picked up the new command yet.
    echo      Close this window, open it fresh, and run this file again.
    echo   2^) The install needed administrator rights.
    echo      Right-click this file and choose "Run as administrator".
    pause
    exit /b 1
  )
)

REM Install dependencies on the first run, or after the project changes.
if not exist "node_modules" (
  echo First-time setup: installing dependencies ^(takes a minute^)...
  call pnpm install
  if errorlevel 1 (
    echo.
    echo ERROR: could not install dependencies. Check the internet connection.
    pause
    exit /b 1
  )
)

echo.
echo Starting the game server...
echo.

REM Open the browser a few seconds later, once the server is actually up.
REM PowerShell rather than `timeout ^&^& start` because nested quoting inside
REM cmd is fragile and this has to work on a booth machine nobody can debug.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 4; Start-Process 'http://localhost:8443'"

echo ==================================================
echo   Browser will open automatically in a few seconds.
echo   If it doesn't, go to: http://localhost:8443
echo.
echo   The game needs the webcam. If Windows or the browser
echo   asks for camera permission, choose Allow.
echo.
echo   Windows Firewall may also ask to allow Node.js on the
echo   first run. Allow it, or just close that box - the game
echo   only needs localhost and works either way.
echo.
echo   Controls while testing (staff only):
echo     D = show/hide debug overlay
echo     R = reset back to the start screen
echo     M = mute / unmute sound
echo     K = clear today's leaderboard (asks first)
echo     E = export the leaderboard as a CSV file
echo.
echo   To STOP the game: close this window,
echo   or click here and press Ctrl+C then Y.
echo ==================================================
echo.

call pnpm run dev

REM If the server stops on its own, the window would normally vanish and take
REM the error message with it. Hold it open so staff can read what happened.
echo.
echo The game server has stopped.
pause
