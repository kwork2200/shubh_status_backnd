#!/bin/sh
set -eu
cd "$(dirname "$0")"
export MONGODB_URI=mongodb://127.0.0.1:27019/shubh_status
export NODE_ENV=development
export HOST=127.0.0.1
if ! nc -z 127.0.0.1 27019; then
  db=.data/mongodb-macos-aarch64-8.0.12/bin/mongod
  if [ ! -x "$db" ]; then db=mongod; fi
  mkdir -p .data/mac-db
  "$db" --dbpath .data/mac-db --bind_ip 127.0.0.1 --port 27019 --nounixsocket --logpath "$PWD/.data/mac.log" --fork
fi
npm run build
node dist/db/socialIndexes.js
exec node dist/server.js
