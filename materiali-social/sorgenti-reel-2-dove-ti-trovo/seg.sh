set -e
V="scale=1080:1920:flags=lanczos,unsharp=5:5:0.35,fps=24,format=yuv420p,setsar=1"
ffmpeg -loglevel error -y -ss 1.5 -i clip/k1.mp4 -vf "$V" -frames:v 60 -an -c:v libx264 -crf 12 -preset fast s1.mkv
ffmpeg -loglevel error -y -ss 1.5 -i clip/k4.mp4 -vf "$V" -frames:v 72 -an -c:v libx264 -crf 12 -preset fast s2.mkv
ffmpeg -loglevel error -y -framerate 24 -i out3/%04d.png -vf "unsharp=5:5:0.35,format=yuv420p,setsar=1" -c:v libx264 -crf 12 -preset fast s3.mkv
ffmpeg -loglevel error -y -framerate 24 -i out4/%04d.png -vf "unsharp=5:5:0.35,format=yuv420p,setsar=1" -c:v libx264 -crf 12 -preset fast s4.mkv
ffmpeg -loglevel error -y -f lavfi -i color=black:s=1080x1920:r=24 -frames:v 108 -vf format=yuv420p,setsar=1 -c:v libx264 -crf 12 s5.mkv
printf "file s%d.mkv\n" 1 2 3 4 5 > lista.txt
ffmpeg -loglevel error -y -f concat -i lista.txt -c:v libx264 -crf 12 -preset fast base.mkv
