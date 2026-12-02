# Monta el anuncio en un solo paso: cortes con zoom alterno, audio limpio y normalizado, textos y stickers.
import json, subprocess
OFF = 0.30
# tramos (en el clip original) y zoom de cada uno: zoom alterno = sensación de varios planos
tramos = [(0.30, 3.39, 1.00), (3.39, 7.70, 1.12), (7.70, 12.60, 1.00), (12.60, 18.40, 1.12),
          (18.40, 23.60, 1.00), (23.60, 26.75, 1.10)]
plan = json.load(open('ov/plan.json'))
fc = []
for i, (a, z, k) in enumerate(tramos):
    w = int(1080 * k) // 2 * 2; h = int(1920 * k) // 2 * 2
    # el zoom se centra un poco más arriba, en la cara
    fc.append(f"[0:v]trim={a}:{z},setpts=PTS-STARTPTS,scale={w}:{h}:flags=lanczos,crop=1080:1920:(iw-1080)/2:(ih-1920)*0.35,setsar=1[v{i}]")
    fc.append(f"[0:a]atrim={a}:{z},asetpts=PTS-STARTPTS[a{i}]")
fc.append("".join(f"[v{i}][a{i}]" for i in range(len(tramos))) + f"concat=n={len(tramos)}:v=1:a=1[vc][ac]")
fc.append("[vc]hqdn3d=1.2:1.2:3:3,unsharp=5:5:0.7:5:5:0,eq=saturation=1.05:contrast=1.03,fps=30[vb]")
fc.append("[ac]highpass=f=80,afftdn=nf=-25,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
inputs = ['-i', 'c.mp4']; prev = 'vb'
for j, s in enumerate(plan):
    inputs += ['-loop', '1', '-t', '30', '-i', 'ov/' + s['f']]
    fade = f"[{j+1}:v]format=rgba,fade=t=in:st={s['a']}:d=0.12:alpha=1[o{j}]"
    fc.append(fade)
    fc.append(f"[{prev}][o{j}]overlay=enable='between(t,{s['a']},{s['z']})':shortest=0[x{j}]"); prev = f"x{j}"
fc.append(f"[{prev}]format=yuv420p[vout]")
dur = round(tramos[-1][1] - OFF, 2)
subprocess.run(['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(fc), '-map', '[vout]', '-map', '[aout]',
                '-t', str(dur), '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k',
                '-movflags', '+faststart', 'anuncio-bebe.mp4'], check=True)
print('ok', dur)
