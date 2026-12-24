#!/bin/sh
# Usage: sh push.sh https://github.com/YOUR_USERNAME/traffic-dash.git
set -e
[ -n "$1" ] || { echo "Give your repository URL"; exit 1; }
git init
git add .
git commit -m "Add Traffic Dash 3D game and Dockerfile"
git branch -M main
git remote add origin "$1"
git push -u origin main
