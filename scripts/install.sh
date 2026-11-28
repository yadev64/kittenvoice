#!/usr/bin/env sh
# KittenVoice installer for macOS and Linux. Idempotent, no sudo.
#   ./scripts/install.sh              full install (deps, engine, model, CLI, agent hooks, launch)
#   ./scripts/install.sh --no-hooks   skip Claude Code / OpenCode integration
#   ./scripts/install.sh --no-start   don't launch the app at the end
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
HOOKS=1
START=1
for a in "$@"; do
  case "$a" in
    --no-hooks) HOOKS=0 ;;
    --no-start) START=0 ;;
    *) echo "unknown option: $a" >&2; exit 1 ;;
  esac
done

say() { printf '\033[36m▸\033[0m %s\n' "$*"; }
fail() { printf '\033[31m✘ %s\033[0m\n' "$*" >&2; exit 1; }

# 1. Node.js 18+
command -v node >/dev/null 2>&1 || fail "Node.js 18+ is required (https://nodejs.org). Install it, then re-run this script."
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 18 ] || fail "Node.js 18+ is required (found $(node -v))."
NODE_BIN=$(command -v node)
say "Node $(node -v)"

# 2. uv (manages Python + the speech engine). Installed into ~/.local/bin if missing.
if command -v uv >/dev/null 2>&1; then UV=$(command -v uv)
elif [ -x "$HOME/.local/bin/uv" ]; then UV="$HOME/.local/bin/uv"
else
  say "Installing uv (Python package manager) into ~/.local/bin"
  if command -v curl >/dev/null 2>&1; then curl -LsSf https://astral.sh/uv/install.sh | env UV_NO_MODIFY_PATH=1 sh
  elif command -v wget >/dev/null 2>&1; then wget -qO- https://astral.sh/uv/install.sh | env UV_NO_MODIFY_PATH=1 sh
  else fail "Need curl or wget to install uv."; fi
  UV="$HOME/.local/bin/uv"
  [ -x "$UV" ] || fail "uv install failed."
fi
say "$("$UV" --version)"

# 3. Linux: the speech engine needs espeak-ng data (bundled via espeakng-loader) and libsndfile;
#    Electron needs the usual GTK/NSS libs, which desktop distros already have.
if [ "$(uname -s)" = "Linux" ] && ! ldconfig -p 2>/dev/null | grep -q libsndfile; then
  say "Note: if audio synthesis fails, install libsndfile (e.g. sudo apt install libsndfile1)."
fi

# 4. App dependencies (Electron, three.js)
say "Installing app dependencies (npm)"
cd "$ROOT"
if [ -f package-lock.json ]; then npm ci --no-audit --no-fund --loglevel=error; else npm install --no-audit --no-fund --loglevel=error; fi
node -e "require('electron')" >/dev/null 2>&1 || fail "Electron did not install correctly (try: npm rebuild electron)."

# 5. Speech engine (Python 3.12 + KittenTTS) in engine/.venv
say "Setting up the speech engine (first run downloads ~1 GB of Python packages)"
"$UV" sync --project "$ROOT/engine" --frozen --quiet || "$UV" sync --project "$ROOT/engine" --quiet

# 6. Download + warm the default voice model now, so the first reply is instant.
say "Downloading the default voice model (KittenML/kitten-tts-2-nano)"
( cd "$ROOT/engine" && "$UV" run --project "$ROOT/engine" python -m kittenvoice_engine.smoke >/dev/null 2>&1 ) \
  && say "Voice model ready" || say "Model warm-up skipped (it will download on first launch)"

# 7. CLI on PATH: ~/.local/bin/kittenvoice
mkdir -p "$HOME/.local/bin"
cat > "$HOME/.local/bin/kittenvoice" <<EOF
#!/usr/bin/env sh
exec "$NODE_BIN" "$ROOT/cli/kittenvoice.mjs" "\$@"
EOF
chmod +x "$HOME/.local/bin/kittenvoice"
say "CLI installed: ~/.local/bin/kittenvoice"
case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) say "Add ~/.local/bin to your PATH to use 'kittenvoice' directly." ;; esac

# 8. Agent integrations
if [ "$HOOKS" = 1 ]; then
  say "Connecting coding agents"
  "$NODE_BIN" "$ROOT/cli/kittenvoice.mjs" install-hooks
fi

# 9. Launch
if [ "$START" = 1 ]; then
  say "Launching KittenVoice"
  "$NODE_BIN" "$ROOT/cli/kittenvoice.mjs" start || true
fi

printf '\n\033[32m✔ KittenVoice is installed.\033[0m  Try: kittenvoice say "Hello there"   ·   kittenvoice settings\n'
