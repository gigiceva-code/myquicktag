set -e
V="scale=1080:1920:flags=lanczos,unsharp=5:5:0.4,fps=24,format=yuv420p,setsar=1"
cut(){ N=$(python3 -c "print(round(($3-$2)*24))"); D=$(python3 -c "print($N/24)"); ffmpeg -loglevel error -y -ss $2 -i clip/$1.mp4 -vf "$5$V" -frames:v $N -af "aresample=48000,apad,atrim=0:$D,afade=t=in:d=0.02,afade=t=out:st=$(python3 -c "print(round($D-0.03,4))"):d=0.03" -ac 2 -c:v libx264 -crf 12 -preset fast -c:a pcm_s16le $4.mkv; }
cut a2 0.65 4.85 s1 "eq=brightness=-0.03:saturation=0.92:gamma_b=1.06,"
cut b3 0.55 3.05 s2 ""
cut cc2 0.6 3.45 s3 ""
cut c5 0.35 1.75 s5 ""
cut c4 0.6 2.2 s6 ""
ffmpeg -loglevel error -y -f lavfi -i color=black:s=1080x1920:r=24 -f lavfi -i anullsrc=r=48000:cl=stereo -t 2.2917 -vf format=yuv420p,setsar=1 -c:v libx264 -crf 12 -c:a pcm_s16le s4.mkv
ffmpeg -loglevel error -y -f lavfi -i color=black:s=1080x1920:r=24 -f lavfi -i anullsrc=r=48000:cl=stereo -t 3.2917 -vf format=yuv420p,setsar=1 -c:v libx264 -crf 12 -c:a pcm_s16le s7.mkv
printf "file s%d.mkv\n" 1 2 3 4 5 6 7 > lista.txt
ffmpeg -loglevel error -y -f concat -i lista.txt -c:v libx264 -crf 12 -preset fast -c:a pcm_s16le base.mkv
