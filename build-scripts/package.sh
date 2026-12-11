#!/bin/sh
# Usage: package.sh [app_dir] [out_dir] [root_dir]. Reads the version from app/content.js.
# Zip layout: MGEN5340_Study_App_vX/ { START HERE - Open Study App.html, README.txt, app/ }
APP=${1:-/home/user/work/app}; OUT=${2:-/mnt/project-files/mgen5340-study-app}; ROOT=${3:-/home/user/work/dist_root}
V=$(sed -n "s/^window.APP_VERSION = '\(.*\)';/\1/p" "$APP/content.js")
N=MGEN5340_Study_App_v$V; T=$(mktemp -d)
mkdir -p "$T/$N" && cp -r "$APP" "$T/$N/app" && cp "$ROOT"/* "$T/$N/" && (cd "$T" && zip -qr -9 -X "$N.zip" "$N") && cp "$T/$N.zip" "$OUT/" && echo "$OUT/$N.zip $(stat -c %s "$T/$N.zip")"
rm -rf "$T"
