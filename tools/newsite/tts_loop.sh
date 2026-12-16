#!/bin/bash
# Chạy lại worker mỗi khi jobs.json có việc mới (dừng khi có tệp /tmp/tts_stop)
cd "$(dirname "$0")"
while [ ! -f /tmp/tts_stop ]; do
  python3 -I tts_worker.py "$1" jobs.json 2>&1 | grep -v -i -E "warn|quota|huggingface|Log in" 
  sleep 20
done
