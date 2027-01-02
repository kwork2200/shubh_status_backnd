#!/bin/bash
set -euo pipefail
# Elastic Beanstalk runs predeploy in the staging directory before switching versions.
source_dir=/var/app/current/uploads
if [[ -d "$source_dir" ]]; then
  cp -a "$source_dir" ./uploads
fi
