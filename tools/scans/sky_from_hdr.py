# real sky photographs (Poly Haven, CC0) -> the game's 4:1 dome pictures, with the sun turned to where the game's sun stands
import sys,struct,io,json,numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
def hdr(p):
    b=open(p,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); s=b[i:j].split(); H,W=int(s[1]),int(s[3]); d=b[j+1:]; o=np.zeros((H,W,4),np.uint8); k=0
    for y in range(H):
        k+=4
        for c in range(4):
            x=0
            while x<W:
                n=d[k]; k+=1
                if n>128: o[y,x:x+n-128,c]=d[k]; k+=1; x+=int(n)-128
                else: o[y,x:x+n,c]=np.frombuffer(d,np.uint8,n,k); k+=int(n); x+=int(n)
    e=np.ldexp(1.0,o[...,3].astype(int)-136); return o[...,:3]*e[...,None]
def old(k,f=sys.argv[3]): # brightness is matched to the painted skies from before (sky_big.dbt, git history Dec 2026)
    u=open(f,'rb').read(); n=struct.unpack('<I',u[:4])[0]; h=json.loads(u[4:4+n]); o=4+n
    for q,l in zip(h['order'],h['len']):
        if q==k: return (np.asarray(Image.open(io.BytesIO(u[o:o+l])).convert('RGB')).astype(float)/255)**2.2*6
        o+=l
J=json.loads(sys.argv[1]); out=sys.argv[2]; info={}
for k,v in J.items():
    f,az,ref,gain,sat,gel,warm=(v+[None,0])[:7] # az, gel: where the game's sun stands; warm: more orange near the horizon
    a=hdr(f'get/hdr/{f}.hdr'); H,W=a.shape[:2]; L=a.mean(2); up=gaussian_filter(np.minimum(L[:H//2],np.percentile(L[:H//2],99.999)),3); y,x=np.unravel_index(up.argmax(),up.shape); el=90-(y+.5)/H*180
    w,h=4096,1024; v=(np.arange(h)+.5)/h; e=(1-v)**2*np.pi/2; u=(np.arange(w)+.5)/w; g=(u-az/360)%1; X=(g*W+x)%W; es=np.where(e<np.radians(gel),e*el/gel,np.radians(el)+(e-np.radians(gel))*(90-el)/(90-gel)) if gel else e; Y=(np.pi/2-es)/np.pi*H-.5; yy,xx=np.meshgrid(Y,X,indexing='ij'); pad=np.concatenate([a,a[:,:2]],1); c=np.stack([map_coordinates(pad[...,q],[yy,xx],order=1,mode='nearest') for q in range(3)],-1)
    r=old(ref); m=float(np.median(r.mean(2)))/float(np.median(c.mean(2)))*gain; c*=m; g=c.mean(2,keepdims=True); c=np.maximum(0,g+(c-g)*sat); hz=np.exp(-e[:,None,None]/.35); c=c*(1+(np.array([1.25,.98,.72])-1)*warm*hz); c=5.9*(1-np.exp(-c/5.9*1.0)) if gain<9 else c
    info[k]=[f,'sun el',round(float(el),1),'gain',round(m,3)]; Image.fromarray((np.clip(c/6,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(f'{out}/sky_{k}.png')
print(json.dumps(info,indent=0))
