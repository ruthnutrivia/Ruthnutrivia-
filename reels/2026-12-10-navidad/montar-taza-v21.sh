#!/bin/bash
# Reel taza (v21, plano lateral cálido): remover, beber, volver a mirar la taza. Sin mirar a cámara.
cd "$(dirname "$0")"
V="scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,hqdn3d=2:2:5:5,unsharp=5:5:0.6:5:5:0,eq=brightness=0.03:gamma=1.08:contrast=1.03:saturation=1.05,setsar=1,fps=30"
corte(){ ffmpeg -v error -y -ss $1 -t $2 -i brutos/v21.mov -an -vf "$V" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p $3; }
corte 9.0 2.4 t1.mp4; corte 12.0 2.6 t2.mp4; corte 15.0 2.6 t3.mp4
printf "file t1.mp4\nfile t2.mp4\nfile t3.mp4\n" > l.txt
ffmpeg -v error -y -f concat -safe 0 -i l.txt -c copy reel-taza-lateral.mp4; rm -f t?.mp4 l.txt
