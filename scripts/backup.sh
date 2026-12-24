#!/bin/bash
# A backup of a SQLite database that may be in use, checked before it counts.
#   bash backup.sh sales.db backups 14      keeps the last 14
set -euo pipefail
db=$1 folder=$2 keep=${3:-14}
mkdir -p "$folder"
new="$folder/$(basename "$db" .db)-$(date +%F-%H%M%S).db"

sqlite3 "$db" "PRAGMA busy_timeout = 10000" "VACUUM INTO '$new'" > /dev/null

answer=$(sqlite3 "$new" "PRAGMA integrity_check" "PRAGMA foreign_key_check")
if [ "$answer" != ok ]; then
  echo "This backup is not good: $answer" >&2
  exit 1
fi

ls -1t "$folder"/*.db | tail -n +$((keep + 1)) | xargs -r rm --
echo "$new, $(stat -c %s "$new") bytes, checked"
