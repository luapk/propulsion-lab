f=$1; k=$(basename $f .mp3)
ffmpeg -loglevel error -y -i $f -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,highpass=f=90,lowpass=f=9500,loudnorm=I=-18:TP=-2:LRA=9,afade=t=in:d=0.02" -ac 1 -ar 44100 -b:a 72k site/audio/kar_$k.mp3
