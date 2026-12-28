#!/bin/bash
# Levels the raw takes in $1 and writes them to audio/surf. Loops sit at an even loudness, hits at an even peak; the mixer (surfsound.js) does the rest.
cd "$1"; O=$(dirname "$0")/../../audio/surf; O=${2:-$O}
for f in *_[0-9].wav; do n=${f%.wav}; k=${n%_*}
 case $k in far|near|lip|tube|glide|rail|wind|under|bubbles|dawn) r=$(ffmpeg -hide_banner -i $f -af volumedetect -f null - 2>&1 | sed -n 's/.*mean_volume: \(.*\) dB/\1/p'); g=$(python3 -c "print(-21-($r))"); hp=30; [ $k = rail ] && hp=300; [ $k = glide ] && hp=160; [ $k = wind ] && hp=140; ffmpeg -v error -y -i $f -af "highpass=f=$hp,volume=${g}dB,alimiter=limit=0.8:level=0" -ar 44100 -b:a 112k $O/$n.mp3;;
 *) p=$(ffmpeg -hide_banner -i $f -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p'); g=$(python3 -c "print(-2-($p))"); ffmpeg -v error -y -i $f -af "silenceremove=start_periods=1:start_threshold=-46dB,volume=${g}dB,alimiter=limit=0.85:level=0,areverse,afade=t=in:d=0.12,areverse" -ar 44100 -b:a 128k $O/$n.mp3;; esac; done
