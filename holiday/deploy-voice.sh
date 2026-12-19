#!/usr/bin/env bash
# Deploys the Frostlight world service (voice signaling, village stats, weather, Frozen Lake meter,
# Santa's sack) to Fly.io and points the site at it. One machine only: voice signaling lives in memory.
# One-time setup: fly apps create frostlight-world && fly volumes create frostlight_data -a frostlight-world -r sjc -s 1
# and the pass secret shared with bloom-delivery, staged into both apps without printing it:
#   S=$(openssl rand -hex 32); for a in frostlight-world bloom-delivery; do printf 'FROSTLIGHT_PASS_SECRET=%s\n' "$S" | fly secrets import -a $a --stage; done; unset S
set -euo pipefail
cd "$(dirname "$0")"
fly deploy --ha=false --remote-only
printf 'window.BITDEPTH_VOICE_URL = "https://frostlight-world.fly.dev";\n' > voice-config.js
echo "World service: https://frostlight-world.fly.dev (publish voice-config.js with the site)"
