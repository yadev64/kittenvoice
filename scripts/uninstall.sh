#!/usr/bin/env sh
# Remove KittenVoice's agent hooks, CLI shim and login item. Leaves the repo, ~/.kittenvoice and the model cache
# unless --purge is given.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
node "$ROOT/cli/kittenvoice.mjs" quit 2>/dev/null || true
node "$ROOT/cli/kittenvoice.mjs" uninstall-hooks || true
rm -f "$HOME/.local/bin/kittenvoice" "$HOME/.config/autostart/kittenvoice.desktop"
if [ "${1:-}" = "--purge" ]; then
  rm -rf "$HOME/.kittenvoice" "$ROOT/engine/.venv" "$ROOT/node_modules"
  echo "Purged settings, logs, engine environment and node_modules. (Hugging Face model cache left in ~/.cache/huggingface.)"
fi
echo "KittenVoice uninstalled. Delete this folder to remove it completely."
