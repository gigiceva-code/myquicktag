set -e
V="scale=1080:1920:flags=lanczos,unsharp=5:5:0.4,fps=24,format=yuv420p,setsar=1"
cut(){ ffmpeg -loglevel error -y -ss $2 -to $3 -i clip/$1.mp4 -vf "$V" -af "aresample=48000,afade=t=in:d=0.02,afade=t=out:st=$(python3 -c "print(round($3-$2-0.03,3))"):d=0.03" -ac 2 -c:v libx264 -crf 12 -preset fast -c:a pcm_s16le $4.mkv; }
cut c2 0.95 4.0 s1
cut c1 0.6 3.5 s2
cut c3 0.6 3.8 s3
cut c5 0.3 1.958 s5
cut c4 0.55 2.5 s6
ffmpeg -loglevel error -y -f lavfi -i color=black:s=1080x1920:r=24 -f lavfi -i anullsrc=r=48000:cl=stereo -t 2.85 -vf format=yuv420p,setsar=1 -c:v libx264 -crf 12 -c:a pcm_s16le s4.mkv
ffmpeg -loglevel error -y -f lavfi -i color=black:s=1080x1920:r=24 -f lavfi -i anullsrc=r=48000:cl=stereo -t 3.8 -vf format=yuv420p,setsar=1 -c:v libx264 -crf 12 -c:a pcm_s16le s7.mkv
printf "file s%d.mkv\n" 1 2 3 4 5 6 7 > lista.txt
ffmpeg -loglevel error -y -f concat -i lista.txt -c:v libx264 -crf 12 -preset fast -c:a pcm_s16le base.mkv
