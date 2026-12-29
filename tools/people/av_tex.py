# clothes and faces: skin found and toned to our students, hair dark, small atlas pictures + region of every vertex
import numpy as np,glob,sys,os,json
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,label
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
R='get/rbx';os.makedirs('avt',exist_ok=True);STD=np.array([.36,.182,.106]);DARK={'Female_Adult_01','Female_Adult_17','Security_Female_01','Security_Male_01','Male_Adult_08','Male_Adult_11'}
def rd(p,m='RGB',s=1024): return np.asarray(Image.open(p).convert(m).resize((s,s),Image.LANCZOS)).astype(float)/255
def raster(uv,I,val,s):
    im=Image.new('F',(s,s),-1.);d=ImageDraw.Draw(im)
    for t in range(0,len(I),3):
        p=[(float(uv[k,0]%1.0001)*s,float((1-uv[k,1])%1.0001)*s) for k in I[t:t+3]]; d.polygon(p,fill=float(np.mean([val[k] for k in I[t:t+3]])),outline=float(np.mean([val[k] for k in I[t:t+3]])))
    return np.asarray(im)
for name in sys.argv[1:]:
    z=np.load(f'av/{name}.npz'); mats=list(z['mats']); T={os.path.basename(p).lower()[:-4]:p for p in glob.glob(f'{R}/{name}/Textures/*')}; P,UV,M,BI,BW,I=[z[k+'0'] for k in('P','UV','M','BI','BW','I')]; H=P[:,1].max(); wt=np.zeros((len(P),24)); np.put_along_axis(wt,BI,BW,1)
    out={}; meta={}
    for part in('body','head'):
        mi=[i for i,m in enumerate(mats) if m.endswith('_'+part)][0]; key=[k for k in T if k.endswith(f'_{part}_color')][0]; c=rd(T[key]); lin=c**2.2; tri=M[I].reshape(-1,3)[:,0]==mi; II=I.reshape(-1,3)[tri].ravel()
        prior=(wt[:,[9,10,14,15]].sum(1)*1.0+wt[:,[8,13]].sum(1)*.55+wt[:,[7,12]].sum(1)*.35+wt[:,[4,5]].sum(1)*1.0+wt[:,[17,21]].sum(1)*.25+wt[:,[3]].sum(1)*.25+wt[:,[18,19,22,23]].sum(1)*.3) if part=='body' else np.ones(len(P)); pr=raster(UV,II,prior,1024)
        # the hands and face say what this person's skin looks like
        r,g,b=c[...,0],c[...,1],c[...,2]; mx,mn=c.max(2),c.min(2); hue=np.degrees(np.arctan2(np.sqrt(3)*(g-b),2*r-g-b)); sat=(mx-mn)/np.maximum(mx,.01); ok=(hue>2)&(hue<42)&(sat>.16)&(sat<.72)&(mx>.28)&(r>g)&(g>=b*.97); seed=ok&(pr>.9)
        if part=='body' and seed.sum()<200: seed=ok&(pr>.5)
        ref=np.median(lin[seed],0) if seed.sum()>50 else STD; lr=np.log(np.maximum(lin,1e-3)); rr=np.log(ref); ch=lambda a:np.stack([a[...,0]-a[...,1],a[...,1]-a[...,2]],-1); d=np.sqrt((((ch(lr)-ch(rr))/np.array([.42,.42]))**2).sum(-1)); L=np.abs(lr.mean(2)-rr.mean())
        m=np.exp(-np.maximum(0,d-.55)**2*2.2)*np.exp(-np.maximum(0,L-.9)**2*2.5)*(1. if part=='body' else np.clip(pr*1.6,0,1)); 
        if part=='body': m*=np.clip((np.where(pr<0,1,pr)-.12)/.08,0,1)
        if part=='body' and name=='Female_Adult_05': m=m*(pr>.75)
        m=np.clip(gaussian_filter(np.clip(m*1.5-.25,0,1),1.2),0,1); k=STD/ref*(.98 if part=='head' else 1.); lum=(lin@[.3,.59,.11])[...,None]; toned=lin*k; lin2=lin*(1-m[...,None])+toned*m[...,None]
        if part=='head':
            # hair painted on the scalp: dark for everybody
            J=z['J'][5]; hz=np.clip((P[:,1]-(H-.105))/.02,0,1)+np.clip((-(P[:,2]-J[2])+.0)/.03,0,1)*(P[:,1]>J[1]+.02); hz=raster(UV,II,np.clip(hz,0,1),1024); hz=gaussian_filter(np.clip(hz,0,1),6); hz=hz*(np.clip((lum[...,0]-.03)/.03,0,1)<.5) if name=='Female_Adult_06' else hz; w=(hz*(1-m))[...,None]; l2=lin2@[.3,.59,.11]; t=np.clip(l2/ max(1e-3,np.percentile(l2[(hz>.5)&(m<.4)],60) if ((hz>.5)&(m<.4)).sum()>50 else .05),0,2.2)[...,None]*np.array([.018,.013,.010]); lin2=lin2*(1-w)+t*w
            if name in DARK:
                yy,xx=np.mgrid[0:1024,0:1024]/1024.; fa=np.sqrt(((xx-.5)/.205)**2+((yy-.37)/np.where(yy<.37,.205,.25))**2); ea=np.minimum(np.hypot((xx-.245)/.035,(yy-.37)/.06),np.hypot((xx-.755)/.035,(yy-.37)/.06)); sm=lambda e,lo,hi:np.clip((e-lo)/(hi-lo),0,1); hm=sm(fa,.98,1.10)*sm(ea,.9,1.25)*(1-sm(yy,.36+.02*0,.43)); 
                hm=np.maximum(hm,((xx>.41)&(yy>1.0-(xx-.40)*.93)&(yy>.6)).astype(float) if name in('Female_Adult_01','Female_Adult_17','Security_Female_01') else 0); hm=gaussian_filter(hm,5); l0=lin@[.3,.59,.11]; md=np.median(l0[hm>.6]); t=np.clip(l0/md,0,2.6)[...,None]**1.25*np.array([.020,.0145,.011]); hm=hm[...,None]; lin2=lin2*(1-hm)+t*hm; m=m*(1-hm[...,0])
                if name=='Security_Male_01':
                    pass
        sel=(m>.75)&(pr>=0) if part=='body' else np.zeros(m.shape,bool)
        if part=='head': sel[270:470,400:624]=True; ll=lin2@[.3,.59,.11]; sel&=ll>np.median(ll[sel])*.8; 
        if sel.sum()>200: g=STD*(.94 if part=='body' else 1)/np.median(lin2[sel],0); mm=np.clip(m*1.15,0,1)[...,None]; lin2=lin2*(1-mm)+lin2*g*mm
        cov=pr>=0; from scipy.ndimage import distance_transform_edt as E; near=E(~cov,return_distances=False,return_indices=True); lin2=lin2[near[0],near[1]]; m2=m[near[0],near[1]]; out[part]=np.dstack([np.clip(lin2,0,1)**(1/2.2),m2]); meta[part]=[round(float(x),3) for x in ref]
        if part=='body': pb=pr
    ex=[m.split('_',1)[1] for m in mats if not m.endswith(('_body','_head','_pistol'))]
    for e in ex:
        k=[q for q in T if q.endswith(f'_{e}_color')]
        if not k: print('no tex',name,e,list(T)); continue
        a=rd(T[k[0]],'RGBA' if e=='opacity' else 'RGB',512); lin=a[...,:3]**2.2
        if e=='opacity':
            al=a[...,3]; l=lin@[.3,.59,.11]; q=np.percentile(l[al>.6],60) if (al>.6).sum()>50 else .1; lin=np.clip(l/q,0,2.4)[...,None]*np.array([.013,.0094,.0072]); near=E(al<.35,return_distances=False,return_indices=True); lin=lin[near[0],near[1]]; out['x']=np.dstack([np.clip(lin,0,1)**(1/2.2),al])
        else: out['x']=np.dstack([a[...,:3],np.ones(a.shape[:2])]) 
    # regions: every uv island is one piece of clothing
    bm=[i for i,m in enumerate(mats) if m.endswith('_body')][0]
    for lod in '01':
        PL,ML,BIL,BWL,IL=[z[k+lod] for k in('P','M','BI','BW','I')]; w=np.zeros((len(PL),24)); np.put_along_axis(w,BIL,BWL,1); t=IL.reshape(-1,3); n=len(PL); g=coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(n,n)); _,cl=connected_components(g,False); reg=np.full(n,3)
        for q in np.unique(cl):
            s=cl==q
            if ML[s][0]!=bm: continue
            legs=w[s][:,16:24].sum(1).mean(); feet=w[s][:,[18,19,22,23]].sum(1).mean(); y=PL[s,1].mean(); reg[s]=2 if feet>.6 or y<.13 else 1 if (legs>.45 and y<1.0) or y<.62 else 0
        out['reg'+lod]=reg
    b=out['body']; prt=raster(UV,I.reshape(-1,3)[(M[I].reshape(-1,3)[:,0]==bm)].ravel(),out['reg0'].astype(float),1024); lin=b[...,:3]**2.2; meta['ml']=[]
    for r in(0,1,2): s=(np.abs(prt-r)<.1)&(b[...,3]<.3); meta['ml'].append([round(float(v),4) for v in(lin[s].mean(0) if s.sum()>20 else [.2,.2,.2])])
    yy,xx=np.mgrid[0:out['head'].shape[0],0:out['head'].shape[1]]/float(out['head'].shape[0]); ex=.19 if name=='Male_Adult_17' else .264; w=np.clip((.0215-np.hypot(xx-ex,yy-.933))/.003,0,1)[...,None]; l=((out['head'][...,:3]**2.2)@[.3,.59,.11])[...,None]; out['head'][...,:3]=(out['head'][...,:3]**2.2*(1-w)+np.minimum(l*np.array([.92,.50,.27]),.35)*w)**(1/2.2)
    if name=='Male_Adult_17':   # no maker's mark on the chest
        B=out['body']; n=B.shape[0]; y0,y1,x0,x1=[int(v*n) for v in(.496,.519,.519,.566)]; c=B[y0:y1,x0:x1,:3]; l=c.mean(2); d=(np.ptp(c,axis=2)<.12)&(l<np.percentile(l,45)); md=np.median(c[d],0); w=((np.ptp(c,axis=2)<.14)&(l>md.mean()+.035)).astype(float); w=np.clip(gaussian_filter(w,1.0)*3,0,1)[...,None]; B[y0:y1,x0:x1,:3]=c*(1-w)+md*w
    if name=='Male_Adult_09':   # plain shirt and no tattoo
        B=out['body']; n=B.shape[0]; 
        for x0,x1,y0,y1,dx,dy in((345,475,425,545,0,-300),(425,500,628,672,-80,0),(68,108,585,672,55,0)):
            x0,x1,y0,y1,dx,dy=[int(v*n/800) for v in(x0,x1,y0,y1,dx,dy)]; h,w_=y1-y0,x1-x0; a=np.minimum(np.minimum(np.arange(h),np.arange(h)[::-1])[:,None],np.minimum(np.arange(w_),np.arange(w_)[::-1])[None]); a=np.clip(a/14.,0,1)[...,None]; src=B[y0+dy:y1+dy,x0+dx:x1+dx,:3].copy(); rim=np.r_[B[y0:y0+4,x0:x1,:3].reshape(-1,3),B[y1-4:y1,x0:x1,:3].reshape(-1,3)]; src+=np.median(rim,0)-np.median(src.reshape(-1,3),0); B[y0:y1,x0:x1,:3]=np.clip(B[y0:y1,x0:x1,:3]*(1-a)+src*a,0,1)
    np.savez_compressed(f'avt/{name}.npz',**out); json.dump(meta,open(f'avt/{name}.json','w')); print(name,meta,[k for k in out],flush=True)
