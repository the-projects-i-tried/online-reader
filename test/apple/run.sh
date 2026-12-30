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
xcrun simctl bootstatus "$device" -b
xcrun simctl openurl "$device" 'https://the-projects-i-tried.github.io/online-reader/?v=2'
sleep 10
xcrun simctl io "$device" screenshot /tmp/reader.png
swift read.swift /tmp/reader.png
