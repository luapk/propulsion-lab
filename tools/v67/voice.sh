#!/bin/bash
# The Captain's two lines over the vending machine film (picture copied). 25 Dec, evening: the DNA line as his glove takes the box, then "smart one" as he pockets her, "ready to go" on the walk.
#   tools/v67/voice.sh <base.mp4 without voices> out.mp4
D=tools/v67; ST="aresample=48000,aformat=channel_layouts=stereo"; V="highpass=f=60,acompressor=threshold=-22dB:ratio=2.5:attack=6:release=140"; R="aecho=0.9:0.6:110|230:0.08|0.04"
ffmpeg -v error -y -i "$1" -i $D/dna.mp3 -i $D/smart_one.mp3 -filter_complex "
[1:a]asplit[x][y];[x]atrim=0.1:2.72,asetpts=PTS-STARTPTS,afade=t=out:st=2.5:d=0.12[x1];[y]atrim=2.95,asetpts=PTS-STARTPTS,afade=t=in:d=0.02[y1];[x1][y1]concat=n=2:v=0:a=1,$V,loudnorm=I=-14.5:TP=-2:LRA=11,$R,$ST,adelay=6080:all=1,apad=whole_dur=16.7[a];
[2:a]atrim=0.72,asetpts=PTS-STARTPTS,afade=t=in:d=0.05,$V,loudnorm=I=-14.5:TP=-2:LRA=11,$R,$ST,adelay=10750:all=1,apad=whole_dur=16.7[b];
[a][b]amix=inputs=2:normalize=0,atrim=0:16.7,asplit[v][k];[0:a]$ST,volume=2.5dB,apad=whole_dur=16.7[f];[f][k]sidechaincompress=threshold=0.03:ratio=3:attack=30:release=350[d];[d][v]amix=inputs=2:normalize=0,alimiter=limit=.87:level=0,atrim=0:16.7,afade=t=out:st=16.1:d=0.6[o]" -map 0:v -map "[o]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "$2"
