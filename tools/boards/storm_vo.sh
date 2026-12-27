#!/bin/bash
# Lays the voices over the joined storm film (picture copied, not re-encoded). Lines picked by Paul, 25 Dec. 27 Dec: 'We needed a lightning rod' over the balcony wide, 'She was always here' over the wireframe ship (Paul). The storm dips 7 dB or so under each line.
#   tools/boards/storm_vo.sh in.mp4 out.mp4
D=tools/boards/storm_vo; ST="aresample=48000,aformat=channel_layouts=stereo"
ffmpeg -v error -y -i "$1" -i $D/rio_match.mp3 -i $D/cap_here.mp3 -i $D/cap_rod.mp3 -i $D/cap_novak.mp3 -filter_complex "
[1:a]$ST,volume=0.5dB,adelay=150:all=1,apad=whole_dur=31[a1];[2:a]$ST,volume=1dB,adelay=22000:all=1,apad=whole_dur=31[a2];[3:a]$ST,volume=1dB,adelay=15500:all=1,apad=whole_dur=31[a3];[4:a]$ST,volume=1.5dB,adelay=27300:all=1,apad=whole_dur=31[a4];
[a1][a2][a3][a4]amix=inputs=4:normalize=0,atrim=0:31,asplit=2[v][k];[k]lowpass=f=4000,volume=6dB[k2];
[0:a]$ST,apad=whole_dur=31,atrim=0:31[f];[f][k2]sidechaincompress=threshold=0.03:ratio=3:attack=40:release=380[d];[d][v]amix=inputs=2:normalize=0,alimiter=limit=0.89:attack=2:release=80:level=false[o]" -map 0:v -map "[o]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "$2"
