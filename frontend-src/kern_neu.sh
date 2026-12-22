#!/bin/sh
# Start-Stile und Start-Symbole neu messen; von Hand ergänzte Einträge in kern-methoden.json bleiben erhalten.
cd "$(dirname "$0")/.." && python3 frontend-src/build.py >/dev/null && cp frontend-src/kern-methoden.json /tmp/kern-methoden.alt && python3 frontend-src/kern_messen.py &&
python3 -c 'import json;p="frontend-src/kern-methoden.json";a=set(json.load(open("/tmp/kern-methoden.alt")))|set(json.load(open(p)));open(p,"w").write(json.dumps(sorted(a),ensure_ascii=False,indent=2)+"\n")' && python3 frontend-src/build.py
