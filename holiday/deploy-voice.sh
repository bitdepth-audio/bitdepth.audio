#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
project="${GOOGLE_CLOUD_PROJECT:-cmd-ctrl-516714}"
region="${VOICE_REGION:-us-central1}"
service="${VOICE_SERVICE:-bitdepth-holiday-voice}"
gcloud run deploy "$service" --source . --project "$project" --region "$region" --allow-unauthenticated --max-instances 1 --concurrency 80 --memory 256Mi --set-env-vars HOST=0.0.0.0
voice_url="$(gcloud run services describe "$service" --project "$project" --region "$region" --format='value(status.url)')"
VOICE_URL="$voice_url" python3 - <<'PY'
import json,os
from pathlib import Path
url=os.environ['VOICE_URL']
if not url.startswith('https://'):
    raise SystemExit('Expected HTTPS service URL')
Path('voice-config.js').write_text('window.BITDEPTH_VOICE_URL = '+json.dumps(url)+';\n')
PY
