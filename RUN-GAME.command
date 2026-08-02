#!/bin/bash
# Double-click this file to start the game. Works even if you don't know coding.
# To stop: close this window, or press Ctrl+C, then press Enter.

cd "$(dirname "$0")" || {
  echo "ERROR: could not find the game folder. Ask the dev team."
  read -p "Press Enter to close this window..."
  exit 1
}

echo "=================================================="
echo "  LOOKSMAXXING EAGLE - starting up, please wait..."
echo "=================================================="
echo ""

# Check Node.js installed
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js is not installed on this computer."
  echo "Ask the dev team to install Node.js first, then try again."
  read -p "Press Enter to close this window..."
  exit 1
fi

# Check pnpm installed, install it if missing (one-time, silent)
if ! command -v pnpm >/dev/null 2>&1; then
  echo "First-time setup: installing pnpm (only happens once)..."
  npm install -g pnpm >/dev/null 2>&1
fi

# Install project dependencies if this is the first run (or something changed)
if [ ! -d "node_modules" ]; then
  echo "First-time setup: installing dependencies (takes a minute)..."
  pnpm install
fi

echo ""
echo "Starting the game server..."
echo ""

# Open the browser automatically after a short delay
( sleep 3 && open "http://localhost:8443" ) &

echo "=================================================="
echo "  Browser will open automatically in a few seconds."
echo "  If it doesn't, go to: http://localhost:8443"
echo ""
echo "  Controls while testing (staff only):"
echo "    D = show/hide debug overlay"
echo "    R = reset back to the start screen"
echo "    M = mute / unmute sound"
echo "    K = clear today's leaderboard (asks first)"
echo "    E = export the leaderboard as a CSV file"
echo ""
echo "  To STOP the game: close this window,"
echo "  or click here and press Ctrl+C."
echo "=================================================="
echo ""

pnpm run dev
