import sys
import numpy as np
from PIL import Image
names=['idle','happy','pounce','oops','drawing']
BG=np.array([0,253,253],float)
out={}
for n in names:
    rgb=np.array(Image.open(f'asset-sources/letterpop/cat-{n}-take.png').convert('RGB')).astype(float)
    d=np.sqrt(((rgb-BG)**2).sum(2))
    a=np.clip((d-40)/(110-40),0,1)
    a3=np.maximum(a,1e-3)[...,None]
    # remove the cyan that bleeds into semi-transparent edge pixels
    clean=np.clip((rgb-(1-a[...,None])*BG)/a3,0,255)
    clean[a==0]=0
    rgba=np.dstack([clean,a*255]).astype(np.uint8)
    out[n]=rgba
# one common crop box for all five, so the poses keep their relative places
boxes=[]
for n,r in out.items():
    ys,xs=np.where(r[...,3]>20)
    boxes.append((xs.min(),ys.min(),xs.max(),ys.max()))
x0=min(b[0] for b in boxes)-6;y0=min(b[1] for b in boxes)-6;x1=max(b[2] for b in boxes)+6;y1=max(b[3] for b in boxes)+6
print('crop',x0,y0,x1,y1)
W=x1-x0;H=y1-y0;scale=640/H
for n,r in out.items():
    im=Image.fromarray(r,'RGBA').crop((x0,y0,x1,y1)).resize((round(W*scale),round(H*scale)),Image.LANCZOS)
    im.save(f'src/letterpop/assets/img/cat-{n}.webp',quality=90,method=6)
    print(n,im.size)
# review sheet on three backgrounds
sheet=Image.new('RGB',(5*330,3*400))
for row,bgc in enumerate([(255,255,255),(20,30,60),(0,255,255)]):
    for i,n in enumerate(names):
        im=Image.open(f'src/letterpop/assets/img/cat-{n}.webp').convert('RGBA')
        im.thumbnail((320,390))
        bg=Image.new('RGB',(330,400),bgc);bg.paste(im,(5,5),im);sheet.paste(bg,(i*330,row*400))
sheet.save(sys.argv[1])
