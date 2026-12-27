#!/bin/bash
# The 6-7 film with its new opening (27 Dec): keypad 0 to 4.5, she's taken 4.5 to 9.5, shelf 67 9.5 to 12.5, then the first cut from its frame 89 on.
# As she hits the glass the whole machine goes to wire for a second (machine() in opening.py), the hum held under it and cut dead when it snaps back.
# Sound is Paul's pick "Film 2": the gun run's pulsing force field (shiphum) builds from the touch until she is pulled in, then energy_4 on the glass. No holo_* clips: those are goblin laughs.
#   tools/v67/join.sh <folder with fA fB fC, frames from opening.py> <first cut of vend_rio67.mp4> out.mp4
F=$1; G=$(cat tools/film_grade.txt); A=audio; L="aresample=48000,aformat=channel_layouts=stereo"; x(){ echo "[$1:a]$3,$L,adelay=$2:all=1[s$1];"; }
ffmpeg -v error -y -framerate 24 -i $F/fA/%04d.png -framerate 24 -i $F/fB/%04d.png -framerate 24 -i $F/fC/%04d.png -i $2 \
 -stream_loop -1 -i $A/sfx_rain.mp3 -i $A/sfx_vkey_1.mp3 -i $A/sfx_vkey_1.mp3 -i $A/sfx_swell.mp3 -i $A/sfx_pass2.mp3 -i $A/sfx_whoosh1.mp3 -i $A/sfx_boom2.mp3 -i $A/sfx_data.mp3 -i $A/sfx_scan.mp3 -i $A/sfx_wood_3.mp3 -i $A/sfx_wood_1.mp3 -i $A/sfx_ui_unlock.mp3 \
 -i $A/sfx_shiphum.mp3 -stream_loop -1 -i $A/sfx_shiphum.mp3 -i $A/sfx_energy_4.mp3 -ss 1 -i $A/sfx_shiphum.mp3 -filter_complex "
[0:v]$G,setsar=1[a];[1:v]setsar=1[b];[2:v]$G,setsar=1[c];[3:v]trim=start_frame=89,setpts=PTS-STARTPTS,setsar=1[d];[a][b][c][d]concat=n=4:v=1,format=yuv420p[v];
[4:a]atrim=0:12.5,volume=0.20,$L,afade=t=in:d=0.25[s4];
$(x 5 990 'volume=11dB')$(x 6 2010 'asetrate=44100*0.92,volume=12dB')$(x 7 3300 'atrim=0:5.2,volume=2dB,afade=t=in:d=0.8,afade=t=out:st=4.6:d=0.5')$(x 8 7560 'volume=1dB')$(x 9 7780 'asetrate=44100*0.8,volume=-1dB')$(x 10 8480 'volume=2dB')$(x 11 9700 'volume=-4dB')$(x 12 10450 'volume=-11dB')$(x 13 11330 'highpass=f=400,volume=-15dB')$(x 14 11960 'highpass=f=300,volume=-14dB')$(x 15 12000 'volume=-3dB')
$(x 16 2060 'atrim=0:2.5,volume=-3dB,afade=t=in:d=0.5,afade=t=out:st=2.35:d=0.15')$(x 17 4480 'atrim=0:4.1,volume=1dB,afade=t=in:d=0.2,afade=t=out:st=3.95:d=0.15')$(x 18 8200 'volume=0dB')$(x 19 8530 'atrim=0:0.95,asetrate=44100*1.12,volume=0dB,afade=t=in:d=0.05,afade=t=out:st=0.78:d=0.06')
[s4][s5][s6][s7][s8][s9][s10][s11][s12][s13][s14][s15][s16][s17][s18][s19]amix=inputs=16:normalize=0:duration=longest,atrim=0:12.5,apad=whole_dur=12.5,alimiter=limit=0.8:level=0[n];
[3:a]atrim=start=3.708,asetpts=PTS-STARTPTS,$L,afade=t=in:d=0.06[o];[n][o]concat=n=2:v=0:a=1[au]" -map "[v]" -map "[au]" -c:v libx264 -preset slow -crf 19 -maxrate 5200k -bufsize 7800k -profile:v main -level 3.1 -g 48 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -movflags +faststart "$3"
