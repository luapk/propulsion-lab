#!/bin/bash
# The one storm film (Paul, 25 Dec): fuse and strike -> balcony: two-shot on the flash, wide with the hand burning, badge tap last -> ship made real.
# The balcony's sound is rebuilt: one electrical storm bed runs under all three shots and on under the ship; the badge's flash strike carries over the cut. No thuds.
#   tools/boards/storm_full.sh <folder with bed1/hit1/hit2/hit3.mp3> out.mp4
S=$1; ST="aresample=48000,aformat=channel_layouts=stereo"
ffmpeg -v error -y -i video/storm_strike_v3.mp4 -i video/rooftop_storm_v2.mp4 -i video/ship_real.mp4 -i $S/bed1.mp3 -i $S/hit3.mp3 -i $S/hit1.mp3 -i $S/hit2.mp3 -filter_complex "
[0:v]fps=24,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[a];
[1:v]scale=1280:720,fps=24,format=yuv420p,setsar=1,split=3[r1][r2][r3];
[r1]trim=start_frame=80:end_frame=111,setpts=PTS-STARTPTS[b1];[r2]trim=start_frame=174:end_frame=291,setpts=PTS-STARTPTS[b2];[r3]trim=start_frame=111:end_frame=167,setpts=PTS-STARTPTS[b3];
[2:v]fps=24,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[c];[a][b1][b2][b3][c]concat=n=5:v=1[v];
[0:a]$ST,atrim=0:13.375,afade=t=out:st=13.2:d=0.17,apad=whole_dur=32[m0];
[1:a]$ST,atrim=7.35:12.1,asetpts=PTS-STARTPTS,highpass=f=140,volume=-7dB,afade=t=in:d=0.1,afade=t=out:st=4.2:d=0.5,adelay=14760:all=1,apad=whole_dur=32[m1];
[2:a]$ST,afade=t=in:d=0.08,adelay=21875:all=1,apad=whole_dur=32[m2];
[3:a]$ST,atrim=0:12.5,volume='if(lt(t,8.6),1.15,1.15-0.65*min(1,(t-8.6)/1.2))':eval=frame,afade=t=in:d=0.12,afade=t=out:st=9.6:d=2.9,adelay=13275:all=1,apad=whole_dur=32[m3];
[4:a]$ST,volume=-2.5dB,adelay=13660:all=1,apad=whole_dur=32[m4];
[5:a]$ST,volume=-4dB,adelay=14620:all=1,apad=whole_dur=32[m5];
[6:a]$ST,atrim=0.09,asetpts=PTS-STARTPTS,volume=0dB,adelay=21600:all=1,apad=whole_dur=32[m6];
[m0][m1][m2][m3][m4][m5][m6]amix=inputs=7:normalize=0:duration=longest,alimiter=limit=0.89:attack=2:release=80:level=false,atrim=0:31[au]" \
 -map "[v]" -map "[au]" -c:v libx264 -preset slow -crf 23 -maxrate 4500k -bufsize 6700k -profile:v main -level 3.1 -g 48 -c:a aac -b:a 160k -shortest -movflags +faststart "$2"
