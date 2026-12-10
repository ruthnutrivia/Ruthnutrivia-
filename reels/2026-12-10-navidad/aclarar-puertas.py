# Aclara el marco/puerta de madera oscura en los laterales de un clip.
# Uso: python3 aclarar-puertas.py entrada.mp4 salida.mp4 xIzq xDer   (o imagen.png salida.png xIzq xDer)
import sys, subprocess, numpy as np
from scipy.ndimage import gaussian_filter
W,H=1080,1920
def mask_espacial(xl,xr):
    x=np.arange(W,dtype=np.float32)
    m=np.clip((xl-x)/25+0.5,0,1)+np.clip((x-xr)/25+0.5,0,1)
    return np.clip(m,0,1)[None,:].repeat(H,0)
def procesa(f,ms):
    f=f.astype(np.float32); R,G,B=f[...,0],f[...,1],f[...,2]
    roj=np.clip((R-B-1.5)/5,0,1)*np.clip((0.85-G/(R+1))/0.25,0,1)*np.clip((60-R)/20,0,1)
    m=gaussian_filter(roj*ms,4)
    m=np.clip(m*1.6,0,1)
    t=np.clip(R/22,0,1)[...,None]
    oscuro=np.array([70,50,32],np.float32); claro=np.array([165,128,88],np.float32)
    obj=oscuro+(claro-oscuro)*t
    tex=(f-gaussian_filter(f,(3,3,0)))*2.5   # conserva algo de veta/detalle
    out=f*(1-m[...,None])+(obj+tex)*m[...,None]
    return np.clip(out,0,255).astype(np.uint8)
src,dst,xl,xr=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4])
ms=mask_espacial(xl,xr)
if src.endswith('.png'):
    from PIL import Image
    Image.fromarray(procesa(np.array(Image.open(src).convert('RGB')),ms)).save(dst); sys.exit()
fps='30'
r=subprocess.Popen(['ffmpeg','-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
w=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',fps,'-i','-','-c:v','libx264','-crf','16','-preset','slow','-pix_fmt','yuv420p',dst],stdin=subprocess.PIPE)
n=W*H*3
while True:
    b=r.stdout.read(n)
    if len(b)<n: break
    w.stdin.write(procesa(np.frombuffer(b,np.uint8).reshape(H,W,3),ms).tobytes())
w.stdin.close(); w.wait(); r.wait()
