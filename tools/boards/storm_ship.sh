#!/bin/bash
# The storm film's sound, rebuilt from its parts with the ship's arrival made dramatic (Paul, 27 Dec). Picture copied, not re-encoded. Then the voices go on as in storm_vo.sh.
#   tools/boards/storm_ship.sh out.mp4      (run from the repo root; the picture comes from video/storm_full.mp4)
# Picture: 21.62 the badge flashes white; 21.875 cut to the wireframe ship with the bolt on it; 23.708 cut, the bolt runs along her making her solid; 25.7 sparks at the tail; 26.0 cut, the whole ship with her lights on.
# The Captain's 'She was always here' is trimmed of dead air so it is over before the ship is whole.
# Paul's braaams: braaam_before swells to its peak on the flash; braaam_ship lands on the 26.0 cut, after a tenth of a second of near silence.
S=tools/boards/storm_sfx; X=tools/boards/ship_sfx; ST="aresample=48000,aformat=channel_layouts=stereo"; B=/tmp/storm_base.wav
ffmpeg -v error -y -i video/storm_strike_v3.mp4 -i video/rooftop_storm_v2.mp4 -i video/ship_real.mp4 -i $S/bed1.mp3 -i $S/hit3.mp3 -i $S/hit1.mp3 -i $S/hit2.mp3 -i $X/braaam_before.mp3 -i $X/strike_2.mp3 -i $X/strike_1.mp3 -i audio/sfx_shipglitch_1.mp3 -i $X/glitch_2.mp3 -i $X/fizz_2.mp3 -i $X/plates_2.mp3 -i $X/plates_1.mp3 -i $X/braaam_ship.mp3 -i audio/sfx_shipglitch_2.mp3 -i $X/fizz_1.mp3 -filter_complex "
[0:a]$ST,atrim=0:13.375,afade=t=out:st=13.2:d=0.17,apad=whole_dur=32[m0];
[1:a]$ST,atrim=7.35:12.1,asetpts=PTS-STARTPTS,highpass=f=140,volume=-7dB,afade=t=in:d=0.1,afade=t=out:st=4.2:d=0.5,adelay=14760:all=1,apad=whole_dur=32[m1];
[2:a]$ST,volume=-9dB,afade=t=in:d=0.08,adelay=21875:all=1,apad=whole_dur=32[m2];
[3:a]$ST,atrim=0:12.5,volume='if(lt(t,8.6),1.15,1.15-0.65*min(1,(t-8.6)/1.2))':eval=frame,afade=t=in:d=0.12,afade=t=out:st=9.6:d=2.9,adelay=13275:all=1,apad=whole_dur=32[m3];
[4:a]$ST,volume=-2.5dB,adelay=13660:all=1,apad=whole_dur=32[m4];
[5:a]$ST,volume=-4dB,adelay=14620:all=1,apad=whole_dur=32[m5];
[6:a]$ST,atrim=0.09,asetpts=PTS-STARTPTS,volume=-1dB,adelay=21600:all=1,apad=whole_dur=32[m6];
[7:a]$ST,volume=5dB,afade=t=out:st=3.2:d=2,adelay=21010:all=1,apad=whole_dur=32[n1];
[8:a]$ST,atrim=0.08,asetpts=PTS-STARTPTS,asplit=2[q1][q2];[q2]volume=2dB,afade=t=out:st=0.9:d=1,adelay=23680:all=1,apad=whole_dur=32[n12];[q1]volume=2dB,afade=t=out:st=2.2:d=1.6,adelay=21840:all=1,apad=whole_dur=32[n2];
[9:a]$ST,atrim=0.06,asetpts=PTS-STARTPTS,volume=8dB,afade=t=out:st=2:d=1.2,adelay=23690:all=1,apad=whole_dur=32[n3];
[10:a]$ST,volume=1dB,adelay=22150:all=1,apad=whole_dur=32[n4];
[11:a]$ST,volume='4*(0.35+0.65*gt(sin(2*PI*11*t)+0.6*sin(2*PI*4.3*t),-0.2))':eval=frame,highpass=f=180,afade=t=out:st=2.6:d=0.4,adelay=21900:all=1,apad=whole_dur=32[n5];
[12:a]$ST,highpass=f=300,volume=3dB,adelay=22050:all=1,apad=whole_dur=32[n6];
[13:a]$ST,volume=5dB,apulsator=hz=0.25:amount=0.7,adelay=23700:all=1,apad=whole_dur=32[n7];
[14:a]$ST,volume=1dB,adelay=25640:all=1,apad=whole_dur=32[n8];
[15:a]$ST,volume=1.5dB,afade=t=out:st=4.2:d=0.8,adelay=25990:all=1,apad=whole_dur=32[n9];
[16:a]$ST,volume=4dB,adelay=24300:all=1,apad=whole_dur=32[n10];
[17:a]$ST,highpass=f=500,volume=2dB,afade=t=out:st=3.5:d=1.4,adelay=26050:all=1,apad=whole_dur=32[n11];
[m0][m1][m2][m3][m4][m5][m6][n1][n2][n3][n4][n5][n6][n7][n8][n10][n12]amix=inputs=17:normalize=0:duration=longest,volume='if(between(t,25.86,25.99),0.12,if(gt(t,25.99),0.55,1))':eval=frame[pre];
[pre][n9][n11]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.89:attack=2:release=90:level=false,atrim=0:31[au]" -map "[au]" $B
D=tools/boards/storm_vo
ffmpeg -v error -y -i video/storm_full.mp4 -i $B -i $D/rio_match.mp3 -i $D/cap_here.mp3 -i $D/cap_rod.mp3 -i $D/cap_novak.mp3 -filter_complex "
[2:a]$ST,volume=0.5dB,adelay=150:all=1,apad=whole_dur=31[a1];[3:a]$ST,asplit=2[h1][h2];[h1]atrim=0.25:2.3,asetpts=PTS-STARTPTS,afade=t=out:st=2:d=0.05[h3];[h2]atrim=2.58,asetpts=PTS-STARTPTS,afade=t=in:d=0.05[h4];[h3][h4]concat=n=2:v=0:a=1,volume=4dB,adelay=22000:all=1,apad=whole_dur=31[a2];[4:a]$ST,volume=1dB,adelay=15500:all=1,apad=whole_dur=31[a3];[5:a]$ST,volume=3dB,adelay=27700:all=1,apad=whole_dur=31[a4];
[a1][a2][a3][a4]amix=inputs=4:normalize=0,atrim=0:31,asplit=2[v][k];[k]lowpass=f=4000,volume=6dB[k2];
[1:a]$ST,apad=whole_dur=31,atrim=0:31[f];[f][k2]sidechaincompress=threshold=0.03:ratio=2.4:attack=40:release=380[d];[d][v]amix=inputs=2:normalize=0,alimiter=limit=0.89:attack=2:release=80:level=false[o]" -map 0:v -map "[o]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "$1"
