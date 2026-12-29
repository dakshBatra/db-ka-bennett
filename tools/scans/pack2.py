# real scans + real twigs -> surf_big.dbt / surf_small.dbt
import os,io,struct,json,sys,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter
import colorsys
# python -I pack2.py OUT_DIR [DIR_WITH_EARLIER_PACKS] : with the second folder the leaf sheets are taken over from there byte for byte (no Blender needed)
T='surf/T';O=sys.argv[1];KEEP=sys.argv[2] if len(sys.argv)>2 else None;ORDER='paint plaster concrete brick pave slab asphalt wood metal bark soil fabric tile yard roof grass hedge'.split();C=4;RW=5;N=1024
rd=lambda f,m:np.asarray(Image.open(f).convert(m)).astype(float)/255
col=np.zeros((RW*N,C*N,3));hei=np.zeros((RW*N,C*N));mean=[]
for i,n in enumerate(ORDER):
    c,h=rd(f'{T}/{n}_c.png','RGB'),rd(f'{T}/{n}_h.png','L');y,x=i//C*N,i%C*N;col[y:y+N,x:x+N]=c;hei[y:y+N,x:x+N]=h;mean.append([round(float(v),4) for v in (c**2.2).reshape(-1,3).mean(0)])
old=rd('surf/old/leaf.png','RGBA')
#      wanted mean light (linear), how much of the old hue
W={0:.16,1:.17,2:.17,3:.14,4:.085,6:.15,7:.16,8:.20,9:.17,10:.15,11:.12,12:.15,13:.15,14:.16}
def hue(c,frm,to,sat=1.,val=1.):
    m=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).convert('HSV');a=np.asarray(m).astype(float);h=a[...,0]/255*360;s=a[...,1]/255
    k=np.zeros(h.shape)
    for lo,hi in frm: d=((h-lo)%360)<=((hi-lo)%360);k=np.maximum(k,d*np.clip((s-.38)/.2,0,1))
    b=a.copy();b[...,0]=to/360*255;b[...,1]=np.clip(a[...,1]*sat,0,255);b[...,2]=np.clip(a[...,2]*val,0,255);r=np.asarray(Image.fromarray(b.astype(np.uint8),'HSV').convert('RGB')).astype(float)/255;return c*(1-k[...,None])+r*k[...,None]
AT=np.zeros((4096,4096,4));S=1024
for i in range(0 if KEEP else 16):
    f=f'cells/{i}.png'
    if os.path.exists(f):
        q=rd(f,'RGBA')
        PK=[(285,350)];OR=[(22,56)]
        if i==2: q[...,:3]=hue(hue(q[...,:3],PK,8,1.35,1.25),[(30,52)],12,1.2,1.0)
        if i==7: q[...,:3]=hue(hue(q[...,:3],PK,322,1.25,1.1),[(30,52)],325,1.05,.95)
        if i==8: q[...,:3]=hue(q[...,:3],[(30,52)],92,.7,.7)
        lin=np.clip(q[...,:3],0,1)**2.2;al=q[...,3];m=(lin.mean(2)*al).sum()/al.sum();lin*=W[i]/m;
        if i in(0,1,3,12,10,6,13): g=lin.mean(2,keepdims=True);lin=np.clip(g+(lin-g)*(1.12 if i!=6 else 1.25),0,None)
        lin*=np.array({1:[.72,1.08,.9],3:[.74,1.08,.9],12:[.84,1.06,.95],0:[.93,1.02,.95],10:[.88,1.05,.92]}.get(i,[1,1,1]))
        q[...,:3]=np.clip(lin,0,1)**(1/2.2)
    elif i==5: q=old[512:1024,512:1024];q=np.asarray(Image.fromarray((q*255).astype(np.uint8)).resize((S,S),Image.LANCZOS)).astype(float)/255
    else: continue
    al=q[...,3].copy();al[:6]=0;al[:,:6]=0;al[:,-6:]=0
    if i not in(6,9,13,14): al[-6:]=0
    near=distance_transform_edt(al<.5,return_distances=False,return_indices=True);c=q[...,:3][near[0],near[1]];far=gaussian_filter(c,(20,20,0));d=distance_transform_edt(al<.5);w=np.clip(d/36,0,1)[...,None];c=c*(1-w)+far*w;y,x=i//4*S,i%4*S;AT[y:y+S,x:x+S]=np.dstack([c,al]);print(i,round(float(al.mean()),2),end=' | ')
def webp(a,q,size=None,**k):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8));im=im.resize(size,Image.LANCZOS) if size else im;b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6,**k);return b.getvalue()
def leaves(name):
    u=open(f'{KEEP}/{name}','rb').read();n=struct.unpack('<I',u[:4])[0];h=json.loads(u[4:4+n]);return u[4+n+sum(h['len'][:2]):]
def write(name,s,qc,qh,ql,lf):
    P=[webp(col,qc,(C*s,RW*s)),webp(hei,qh,(C*s,RW*s)),leaves(name) if KEEP else webp(AT,ql,(lf,lf),alpha_quality=70)];hd=json.dumps({'n':s,'cols':C,'order':ORDER,'mean':mean,'len':[len(p) for p in P]}).encode();open(f'{O}/{name}','wb').write(struct.pack('<I',len(hd))+hd+b''.join(P));print(name,[len(p)//1024 for p in P],'KB')
write('surf_big.dbt',1024,72,62,78,3072);write('surf_small.dbt',512,74,66,76,1536)
if not KEEP: q=Image.fromarray((AT*255).astype(np.uint8)).resize((1400,1400),Image.LANCZOS);b=Image.new('RGB',q.size,'#8fa7b8');b.paste(q,(0,0),q);b.save('look.jpg',quality=88)
