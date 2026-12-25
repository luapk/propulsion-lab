#!/bin/bash
# The vending machine film's picture and machine sound, no voices. The keychain-on-the-belt shot (clip 5) is out:
# Paul did not want the toy's eyes moving. The glove shot is held a second longer to carry his lines.
#   tools/v67/cut.sh <folder with 1.mp4 to 4.mp4> base.mp4      then tools/v67/voice.py base.mp4 out.mp4
python3 tools/v67/stilleyes.py $1/3.mp4 $1/3still.mp4   # the boxed toy must not blink
C="$1"; G=$(cat tools/film_grade.txt)
ffmpeg -v error -y -i $C/1.mp4 -i $C/2.mp4 -i $C/3still.mp4 -i $C/4.mp4 -stream_loop -1 -i audio/sfx_rain.mp3 -filter_complex "
[0:v]trim=0.15:3.75,setpts=PTS-STARTPTS[v1];[1:v]trim=0.9:3.5,setpts=PTS-STARTPTS[v2];[2:v]trim=0.1:4.0,setpts=PTS-STARTPTS[v3];[3:v]trim=0:4,setpts=PTS-STARTPTS[v4];
[v1][v2][v3][v4]concat=n=4:v=1,scale=1280:720:flags=lanczos,$G,tpad=stop_mode=clone:stop_duration=1,trim=0:14.5,fade=t=out:st=13.65:d=0.42,format=yuv420p[v];
[0:a]atrim=0.15:3.75,asetpts=PTS-STARTPTS,volume=1.2,afade=t=out:st=3.5:d=0.1[a1];[1:a]atrim=0.9:3.5,asetpts=PTS-STARTPTS,volume=1.5,afade=t=in:d=0.05,afade=t=out:st=2.5:d=0.1[a2];[2:a]atrim=0.1:4.0,asetpts=PTS-STARTPTS,volume=2.6,afade=t=in:d=0.05,afade=t=out:st=3.8:d=0.1[a3];[3:a]atrim=0:4,asetpts=PTS-STARTPTS,volume=2.2,afade=t=in:d=0.05,afade=t=out:st=3.8:d=0.2[a4];
[a1][a2][a3][a4]concat=n=4:v=0:a=1,apad=whole_dur=14.5[aa];[4:a]atrim=0:14.5,volume=0.14[r];[aa][r]amix=inputs=2:normalize=0,alimiter=limit=0.9,loudnorm=I=-18:TP=-1.5:LRA=11,aresample=48000[a]" -map "[v]" -map "[a]" -t 14.5 -c:v libx264 -preset slow -crf 25 -maxrate 3000k -bufsize 4500k -profile:v main -level 3.1 -g 48 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -movflags +faststart "$2"
