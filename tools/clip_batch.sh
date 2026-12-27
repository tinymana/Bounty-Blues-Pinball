#!/bin/sh
# Compresses cut-*.mp4 clips for the web (muted, small, instant start). Usage: tools/clip_batch.sh <folder>
for f in "$1"/cut-*.mp4; do k=$(basename "$f"); pre=""
  # this camera push runs off the actor's face: keep the opening, drawn "on twos" at half speed
  [ "$k" = cut-ch4-1.mp4 ] && pre="trim=end=1.9,setpts=2*(PTS-STARTPTS),"
  ffmpeg -v error -y -i "$f" -an -vf "${pre}scale=800:600:flags=lanczos,hqdn3d=1.5:1:3:3,fps=24,format=yuv420p" -c:v libx264 -profile:v high -preset slow -crf 26 -maxrate 1600k -bufsize 3200k -movflags +faststart "public/art/$k"
  echo "$k $(($(stat -c %s "public/art/$k")/1024)) KB"; done
