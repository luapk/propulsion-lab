#!/bin/bash
# The vending machine film's picture and machine sound, no voices. The keychain-on-the-belt shot (clip 5) uses
# frames 23 to 89 only: her eyes are open there; before 22 and after 90 she blinks, and Paul wants no wink.
#   tools/v67/cut.sh <folder with 1.mp4 to 4.mp4> base.mp4      then tools/v67/voice.py base.mp4 out.mp4
python3 tools/v67/stilleyes.py $1/3.mp4 $1/3still.mp4   # the boxed toy must not blink
C="$1"; G=$(cat tools/film_grade.txt)
ffmpeg -v error -y -i $C/1.mp4 -i $C/2.mp4 -i $C/3still.mp4 -i $C/4.mp4 -i $C/5.mp4 -stream_loop -1 -i audio/sfx_rain.mp3 -filter_complex "
[0:v]trim=0.15:3.75,setpts=PTS-STARTPTS[v1];[1:v]trim=0.9:3.5,setpts=PTS-STARTPTS[v2];[2:v]trim=0.1:3.5,setpts=PTS-STARTPTS[v3];[3:v]trim=0:4,setpts=PTS-STARTPTS[v4];[4:v]trim=start_frame=23:end_frame=90,setpts=PTS-STARTPTS[v5];
[v1][v2][v3][v4][v5]concat=n=5:v=1,scale=1280:720:flags=lanczos,$G,tpad=stop_mode=add:stop_duration=1:color=black,trim=0:16.6,fade=t=out:st=15.85:d=0.5,format=yuv420p[v];
[0:a]atrim=0.15:3.75,asetpts=PTS-STARTPTS,volume=1.2,afade=t=out:st=3.5:d=0.1[a1];[1:a]atrim=0.9:3.5,asetpts=PTS-STARTPTS,volume=1.5,afade=t=in:d=0.05,afade=t=out:st=2.5:d=0.1[a2];[2:a]atrim=0.1:3.5,asetpts=PTS-STARTPTS,volume=2.6,afade=t=in:d=0.05,afade=t=out:st=3.3:d=0.1[a3];[3:a]atrim=0:4,asetpts=PTS-STARTPTS,volume=2.2,afade=t=in:d=0.05,afade=t=out:st=3.9:d=0.1[a4];[4:a]atrim=0.958:3.75,asetpts=PTS-STARTPTS,volume=5,afade=t=in:d=0.05,afade=t=out:st=2.3:d=0.45[a5];
[a1][a2][a3][a4][a5]concat=n=5:v=0:a=1,apad=whole_dur=16.6[aa];[5:a]atrim=0:16.6,volume=0.14[r];[aa][r]amix=inputs=2:normalize=0,alimiter=limit=0.9,loudnorm=I=-18:TP=-1.5:LRA=11,aresample=48000[a]" -map "[v]" -map "[a]" -t 16.6 -c:v libx264 -preset slow -crf 25 -maxrate 3000k -bufsize 4500k -profile:v main -level 3.1 -g 48 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -movflags +faststart "$2"
