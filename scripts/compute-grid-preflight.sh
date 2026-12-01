#!/usr/bin/env bash
set -euo pipefail
[[ $(hostname -s) == wise2 ]] || { echo 'Wrong host'; exit 1; }
echo '=== STORAGE ==='
df -h / /mnt/wise2-ai
mountpoint -q /mnt/wise2-ai || { echo 'AI storage not mounted'; exit 1; }
lsblk -o NAME,SIZE,ROTA,TYPE,MOUNTPOINTS
free -h
echo '=== GPU ==='
nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version,compute_cap --format=csv
if command -v nvcc >/dev/null; then nvcc --version; nvcc --list-gpu-arch; else echo 'CUDA compiler unavailable'; fi
echo '=== EXISTING INFERENCE ==='
if command -v ollama >/dev/null; then timeout 15 ollama list || true; fi
curl --max-time 5 --fail --silent http://127.0.0.1:11434/api/version || true
printf '\nPreflight only; no installation or service changes.\n'
