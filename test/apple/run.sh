#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
xcodebuild -version
xcrun simctl list devices available -j > devices.json
device=$(python3 - "$1" <<'PY'
import json,sys
devices=json.load(open("devices.json"))["devices"]
for runtime in sorted([r for r in devices if '.iOS-' in r],key=lambda r:list(map(int,r.split('.iOS-')[1].split('-'))),reverse=True):
    for d in devices[runtime]:
        if d["name"].startswith(sys.argv[1]) and d["isAvailable"]:
            print("Testing",d["name"],runtime,file=sys.stderr)
            print(d["udid"])
            sys.exit(0)
sys.exit("No simulator for "+sys.argv[1])
PY
)
python3 -u server.py > /tmp/reader-events.jsonl &
server=$!
trap 'kill "$server" || true' EXIT
for tick in {1..60}; do
  if curl -fs --noproxy '*' http://127.0.0.1:8072/ >/dev/null; then break; fi
  if ! kill -0 "$server"; then echo 'Test server stopped'; exit 1; fi
  sleep 1
done
curl --noproxy '*' -fsS http://127.0.0.1:8072/ | grep 'probe.js'
xcrun simctl bootstatus "$device" -b
xcrun simctl openurl "$device" 'http://localhost:8072/?simulator'

set +e
xcodebuild test -project Reader.xcodeproj -scheme Reader -destination "platform=iOS Simulator,id=$device" -parallel-testing-enabled NO 2>&1 | tee /tmp/reader-build.log | grep -E 'error:|Test |READER|warning:|failed|succeeded|Tap |Press |Swipe |Safari|WebView|Slider|Button,|StaticText,' | cut -c1-450
result=${PIPESTATUS[0]}
cat /tmp/reader-events.jsonl
xcrun simctl openurl "$device" 'https://the-projects-i-tried.github.io/online-reader/?v=2'
sleep 12
xcrun simctl io "$device" screenshot /tmp/reader.png
swift read.swift /tmp/reader.png
set -e
if [ "$result" -ne 0 ]; then tail -30 /tmp/reader-build.log | cut -c1-450; exit "$result"; fi
python3 verify.py /tmp/reader-events.jsonl

