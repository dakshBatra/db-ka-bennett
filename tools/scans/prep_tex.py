# turns the downloaded scans into the pictures the packer wants; old sheet supplies the few surfaces that stay
import struct,json,io,sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
R=sys.argv[1]  # the surf_big.dbt from before the scans
u=open(R,'rb').read(); n=struct.unpack('<I',u[:4])[0]; h=json.loads(u[4:4+n]); o=4+n; P=[]
for l in h['len']: P.append(Image.open(io.BytesIO(u[o:o+l]))); o+=l
C,H,N=np.asarray(P[0].convert('RGB')).astype(float)/255,np.asarray(P[1].convert('L')).astype(float)/255,h['n']; P[2].save('surf/old/leaf.png')
grad=lambda a:float(np.sqrt(((np.roll(a,1,0)-np.roll(a,-1,0))**2+(np.roll(a,1,1)-np.roll(a,-1,1))**2).mean()))
#      scan, keep of the large blotches, keep of colour, bump against the old one, gamma
S={'plaster':('painted_plaster_wall',.55,.5,.9),'concrete':('brushed_concrete',.8,.6,1),'brick':('brick_wall_006',.8,1,1.3),'pave':('concrete_pavers_02',.7,.8,1.2),'slab':('concrete_pavement_02',.75,.7,1),'asphalt':('asphalt_04',.7,.4,1.1),'wood':('plywood',.8,.9,.8),'bark':('japanese_camphor_bark',.7,.8,1.3),'soil':('brown_mud_dry',.8,.8,1.2),'fabric':('rough_linen',.5,.2,1),'yard':('concrete_floor_worn_001',1,.5,.8),'roof':('corrugated_iron_02',.7,.6,1.3),'grass':('leafy_grass',.7,.75,1.2)}
prev=[]
for i,k in enumerate(h['order']):
    y,x=i//h['cols']*N,i%h['cols']*N; c0,h0=C[y:y+N,x:x+N],H[y:y+N,x:x+N]
    if k in S:
        s,lo,sat,b=S[k]; c=np.asarray(Image.open(f'get/tex/{s}_d.jpg').convert('RGB').resize((N,N),Image.LANCZOS)).astype(float)/255; a=np.asarray(Image.open(f'get/tex/{s}_h.jpg').convert('L').resize((N,N),Image.LANCZOS)).astype(float)/255
        c=c**2.2; m=c.mean((0,1)); r=c/m; low=gaussian_filter(r,(60,60,0),mode='wrap'); r=r/low*(low**lo); g=r.mean(2,keepdims=True); r=g+(r-g)*sat; r/=r.mean((0,1)); mm=(c0**2.2).mean((0,1)); mm=np.full(3,mm.mean()) if k not in('grass','soil') else mm; c=np.clip(r*min(.32,mm.mean())*(mm/mm.mean()),0,1)**(1/2.2)
        a-=gaussian_filter(a,40,mode='wrap'); a=a*(grad(h0)*b/max(1e-6,grad(a))); a=np.clip(.5+a,0,1); print(k,s,'std',round(float(a.std()),3),'old',round(float(h0.std()),3),round(float(h0.mean()),2))
    else: c,a=c0,h0
    Image.fromarray((c*255+.5).astype(np.uint8)).save(f'surf/T/{k}_c.png'); Image.fromarray((a*255+.5).astype(np.uint8)).save(f'surf/T/{k}_h.png'); prev.append((k,c0,h0,c,a))
W=Image.new('RGB',(6*200,3*2*205))
for i,(k,c0,h0,c,a) in enumerate(prev):
    q=i%6*200; W.paste(Image.fromarray((c0*255).astype(np.uint8)).resize((198,198)),(q,i//6*410)); W.paste(Image.fromarray((c*255).astype(np.uint8)).resize((198,198)),(q,i//6*410+202))
W.save('surf/prev.jpg'); 
