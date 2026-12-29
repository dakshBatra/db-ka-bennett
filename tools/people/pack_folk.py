# people -> folk_big.dbt / folk_small.dbt : pictures, two levels of bodies, recorded movement, things they wear
import numpy as np,struct,json,io,sys,os
from PIL import Image
from scipy.spatial import cKDTree
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oldfolk import load
AV='Male_Adult_04 Male_Adult_06 Male_Adult_07 Male_Adult_08 Male_Adult_09 Male_Adult_10 Male_Adult_11 Male_Adult_15 Male_Adult_17 Male_Adult_20 Business_Male_06 Sports_Male_04 Security_Male_01 Female_Adult_01 Female_Adult_05 Female_Adult_06 Female_Adult_07 Female_Adult_08 Female_Adult_09 Female_Adult_12 Female_Adult_14 Female_Adult_17 Security_Female_01'.split()
short=lambda n:{'Male_Adult_':'m','Female_Adult_':'f'}.get(n[:-2],{'Business_Male_06':'prof','Sports_Male_04':'sport','Security_Male_01':'gm','Security_Female_01':'gf'}.get(n))+(n[-2:] if 'Adult' in n else '')
out=sys.argv[1]
# ---------------- movement
def Q(n): z=np.load(f'an/{n}.npz'); return z['q'].copy(),z['p'].copy()
def cont(q):
    for i in range(1,len(q)): s=(q[i]*q[i-1]).sum(-1)<0; q[i][s]*=-1
    return q
nrm=lambda q:q/np.linalg.norm(q,axis=-1,keepdims=True)
def lerpq(a,b,k): s=np.where((a*b).sum(-1,keepdims=True)<0,-1,1); return nrm(a*(1-k)+b*s*k)
def loop(q,p,lo,hi,fade=6):
    best=None; T=len(q)
    if T<=hi+fade+1: hi=max(lo,T-fade-2)
    lo=min(lo,hi)
    for a in range(0,max(1,T-lo-fade),3):
        for N in range(lo,min(hi,T-a-fade-1)+1,3):
            d=(1-np.abs((q[a]*q[a+N]).sum(-1))).sum()+(1-np.abs((q[a+2]*q[a+N+2]).sum(-1))).sum()+((p[a]-p[a+N])**2).sum()*20
            if best is None or d<best[0]: best=(d,a,N)
    d,a,N=best; q2=q[a:a+N].copy(); p2=p[a:a+N].copy()
    for i in range(fade): k=.5+.5*(i+.5)/fade if 0 else (i+1)/(fade+1); q2[i]=lerpq(q[a+N+i],q[a+i],k); p2[i]=p[a+N+i]*(1-k)+p[a+i]*k
    return q2,p2,d
def cyc(n): # one walking cycle: straight-line travel taken out
    q,p=Q(n); N=len(q)-1; v=(p[-1]-p[0]); t=np.arange(N+1)/N; p=p-t[:,None]*np.array([v[0],0,v[2]]); e=q[-1]; q=q[:N+1].copy()
    for i in range(N+1): k=i/N; 
    q0=q[0].copy()
    for i in range(3): k=(i+.5)/3*.5+.5; q[i]=lerpq(lerpq(q[N],q[i],.5) if i==0 else q[i],q[i],k)
    p[:,0]-=p[:N,0].mean(); p[:,2]-=p[:N,2].mean(); return q[:N],p[:N],float(v[2]),N/15.
C={'m':{},'f':{}}; info=[]
def put(s,name,q,p,fps,**k): C[s][name]=dict(q=cont(q),p=p,fps=fps,**k); info.append((s,name,len(q),fps,k))
conj=lambda q:q*np.array([-1,-1,-1,1])
def mul(a,b): x1,y1,z1,w1=np.moveaxis(a,-1,0); x2,y2,z2,w2=np.moveaxis(b,-1,0); return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
def upper(sq,uq,bones,head=0): # arms of one recording on the body of another
    N=len(sq); idx=np.arange(N)%len(uq); u=uq[idx]; r=sq.copy(); rel=mul(sq[:,3],conj(u[:,3]))
    for b in bones: r[:,b]=nrm(mul(rel,u[:,b]))
    if head:
        for b in(4,5): r[:,b]=lerpq(sq[:,b],nrm(mul(rel,u[:,b])),head)
    return r
LA=[6,7,8,9,10]; RA=[11,12,13,14,15]
MV={'walk':dict(m='walk_neutral',f='walk_neutral'),'walk2':dict(m='walk_cool_01',f='walk_cool_01'),'walk3':dict(m='walk_stroll_01',f='walk_stroll_01'),'walk4':dict(m='walk_neutral_01',f='walk_self-assured'),'walkfast':dict(m='walk_fast_01',f='walk_fast_01'),'run':dict(m='run_neutral_01',f='run_neutral_01'),'flee':dict(m='run_fast_01',f='run_fast_01'),'jog':dict(m='run_slow_01',f='run_slow_01')}
for n,d in MV.items():
    for s in 'mf': q,p,v,sec=cyc(f'{s}_{d[s]}'); put(s,n,q,p,15,mv=round(v,3),sec=round(sec,3))
#      name: source, shortest, longest (pictures at 15 a second), kept every nth
ST={'idle':('idle_neutral_01',110,170,2),'idle2':('idle_waiting_01',130,190,2),'idle3':('idle_look_around_01',40,60,2),'nervous':('idle_nervous_01',110,150,2),'phone':('cell_phone_textmessage',120,170,2),'talk':('gestic_talk_neutral_01',120,180,2),'talk2':('gestic_talk_excited_01',110,160,1.5),'talk3':('gestic_talk_relaxed_01',120,170,2),'angry':('gestic_talk_angry_01',80,120,1.5),'laugh':('gestic_laugh_loud',90,140,1.5),'listen':('gestic_listen_accept_01',22,46,2),'sit':('sit_chair_idle_neutral_01',110,160,2),'sit2':('sit_chair_idle_relaxed_01',110,160,2),'desk':('sit_table_idle_neutral_01',110,150,2),'cook':('work_table',110,160,1.5),'cook2':('work_mid',110,150,1.5),'dance':('dancing_neutral',90,130,1),'dance2':('dancing_cool',90,130,1),'dance3':('dancing_silly',90,120,1),'cheer':('cheer_01',70,110,1),'clap':('claphands_01',40,70,1),'film':('take_picture',60,110,2),'squat':('crouch_idle',60,100,2),'drink':('drink_drinking',100,150,2)}
def every(q,p,k):
    N=len(q); M=int(round(N/k)); t=np.arange(M)*N/M; i=t.astype(int); u=(t-i)[:,None]; j=(i+1)%N; return lerpq(q[i],q[j],u[...,None]),p[i]*(1-u)+p[j]*u
full={}
for n,(src,lo,hi,k) in ST.items():
    for s in 'mf': q,p,d=loop(*Q(f'{s}_{src}'),lo,hi); full[s,n]=(q,p); q2,p2=every(q,p,k); put(s,n,q2,p2,round(15*len(q2)/len(q),3),e=round(float(d),2))
q,p,d=loop(*Q('m_cell_phone_talk_01'),110,160)
for s in 'mf': q2,p2=every(q,p*(1 if s=='m' else 1.02),2); put(s,'call',q2,p2,7.5)
for s in 'mf':
    sq,sp=full[s,'sit']; s2,sp2=full[s,'sit2']; fit=lambda uq,N:every(uq,np.zeros((len(uq),3)),len(uq)/N)[0]
    q=upper(sq,fit(full[s,'phone'][0],len(sq)),LA+RA,.75); a,b=every(q,sp,2); put(s,'sitphone',a,b,7.5)
    q=upper(s2,fit(full[s,'talk2'][0],len(s2)),RA,.5); a,b=every(q,sp2,1.5); put(s,'sittalk',a,b,10)
    for n,src in(('wave','wave_01'),('dust','idle_dust_01'),('crouchin','crouch_in'),('crouchout','crouch_out')):
        q,p=Q(f'{s}_{src}')
        if n[:3]=='cro': p=p-np.linspace(0,1,len(p))[:,None]*np.array([p[-1,0]-p[0,0],0,p[-1,2]-p[0,2]]); a,b=every(q,p,1.5)
        else: a,b=(q,p) if n=='wave' else every(q,p,1.5)
        put(s,n,a,b,15 if n=='wave' else 10,once=1)
frames=sum(len(c['q']) for s in C for c in C[s].values()); print('pictures of movement',frames)
QB=[];PB=[];HC={'m':{},'f':{}}; o=0
for s in 'mf':
    for n,c in C[s].items():
        q=c['q']*np.where(c['q'][...,3:]<0,-1,1); QB.append(np.round(q[...,:3]*32767).astype('<i2')); PB.append(np.round(np.clip(c['p'],-1.6,1.6)/1.6*32767).astype('<i2')); HC[s][n]={'o':o,'n':len(q),'fps':c['fps'],**{k:v for k,v in c.items() if k in('mv','sec','once')}}; o+=len(q)
for i in info: print(*i[:4],i[4],end=' | ')
print()
# ---------------- bodies
H={'av':[],'clips':HC}; V={k:[] for k in('pos','nor','uv','bi','bw')}; IX=[]; nv=ni=0; pics=[]; xs=0
J={s:np.load(f'av/{r}.npz')['J'] for s,r in(('m','Male_Adult_08'),('f','Female_Adult_07'))}; R0={}
for k,name in enumerate(AV):
    z=np.load(f'av/{name}.npz'); t=np.load(f'avt/{name}.npz'); me=json.load(open(f'avt/{name}.json')); mats=list(z['mats']); ty=np.array([0 if m.endswith('_body') else 1 if m.endswith('_head') else 2 if m.endswith('_opacity') else 9 if m.endswith('_pistol') else 3 for m in mats]); L=[]
    for lod in '01':
        P,N,U,M,B,W,I=[z[c+lod] for c in('P','N','UV','M','BI','BW','I')]; N=np.nan_to_num(N); bad=np.linalg.norm(N,axis=1)<.5; N[bad]=[0,1,0]; T=ty[M]; tri=I.reshape(-1,3); tri=tri[(T[tri]!=9).all(1)]; use=np.unique(tri); mp=np.full(len(P),-1); mp[use]=np.arange(len(use)); tri=mp[tri]
        reg=t['reg'+lod][use]; code=T[use]*8+np.where(T[use]==0,reg,3); w4=np.round(W[use]*255).astype(int); w4[:,0]+=255-w4.sum(1)
        # draw order: cut-out hair last
        c=code[tri[:,0]]//8; tri=tri[np.argsort(c==2,kind='stable')]
        V['pos'].append(np.c_[np.round(P[use]/2*32767),code*256].astype('<i2')); V['nor'].append(np.round(np.c_[N[use],np.zeros(len(use))]*127).astype('i1')); uv=np.clip(U[use],0,1); V['uv'].append(np.round(np.c_[uv[:,0],1-uv[:,1]]*65535).astype('<u2')); V['bi'].append(B[use].astype('u1')); V['bw'].append(w4.astype('u1')); IX.append(tri.ravel().astype('<u2')); L.append([nv,len(use),ni,tri.size]); nv+=len(use); ni+=tri.size
    hd=[i for i in range(len(mats)) if ty[i]==1][0]; s=(z['M0']==hd); u=z['UV0'][s]; p=z['P0'][s]; e=(u[:,0]>.17)&(u[:,0]<.36)&(u[:,1]<.14)&(p[:,1]>J['m' if 'Male' in name.replace('Female','') else 'f'][5][1]); ey=p[e]; sx='f' if 'Female' in name else 'm'
    ex=ey[np.abs(ey[:,0])>.012] if len(ey) else p; eye=[round(float(ex[:,1].mean()),4),round(float(ex[:,2].max()),4)]
    H['av'].append({'k':short(name),'sex':sx,'lod':L,'eye':eye,'top':round(float(p[:,1].max()),3),'x':-1 if 'x' not in t else xs,'cut':int('Security' not in name),'ml':me['ml']}); xs+='x' in t; pics.append(t); R0[short(name)]=(z,ty)
    print(short(name),eye,len(ey),end=' ')
print()
# ---------------- things they wear, taken from the old kit and fitted to the new bodies
OH,OA,OI=load(); OJ=OH['J']; B19=[0,1,2,4,5,6,7,8,9,11,12,13,14,16,17,18,20,21,22]
PV={k:[] for k in('pos','nor','col','bi','bw')}; PI=[]; pn=pi=0; H['prop']={}
def prop(name,P,N,C4,B,W,tri):
    global pn,pi
    w=np.round(W*255).astype(int); w[:,0]+=255-w.sum(1); PV['pos'].append(np.c_[np.round(P/2*32767),np.zeros(len(P))].astype('<i2')); PV['nor'].append(np.round(np.c_[N,np.zeros(len(P))]*127).astype('i1')); PV['col'].append(np.asarray(C4).astype('u1')); PV['bi'].append(B.astype('u1')); PV['bw'].append(np.clip(w,0,255).astype('u1')); PI.append(np.asarray(tri).ravel().astype('<u2')); H['prop'][name]=[pn,len(P),pi,np.asarray(tri).size]; pn+=len(P); pi+=np.asarray(tri).size
def get(k): a,n,i,m=OH['mesh'][k]; s=slice(a,a+n); W=OA['bw'][s].astype(float); return OA['pos'][s].copy(),OA['nor'][s][:,:3]/127.,OA['col'][s].copy(),np.array(B19)[np.minimum(OA['bi'][s],18)],W/W.sum(1,keepdims=True),OI[i:i+m].reshape(-1,3)
def one(b,n): return np.tile([b,0,0,0],(n,1)),np.tile([1.,0,0,0],(n,1))
OE={'m':(1.571,.108),'f':(1.531,.104)}   # where the old faces had their eyes
for lod in '01':
    for k in('h_m_turban','h_m_cap','a_specsm','a_specsf'):
        P,N,c,B,W,tri=get(k+lod); s='f' if k.endswith('f') else 'm'
        if k[0]=='h': keep=(c[:,3][tri]==6).all(1); tri=tri[keep]; u=np.unique(tri); mp=np.zeros(len(P),int); mp[u]=np.arange(len(u)); P,N,c,tri=P[u],N[u],c[u],mp[tri]
        P[:,1]-=OE[s][0]; P[:,2]-=OE[s][1]; 
        if k=='h_m_turban': y0=P[:,1].min(); P=P*np.array([.90,.78,.93])+np.array([0,y0*.22-.004,0])
        B,W=one(5,len(P)); prop({'h_m_turban':'turban','h_m_cap':'cap','a_specsm':'specsm','a_specsf':'specsf'}[k]+lod,P,N,c,B,W,tri)
def surface(av): z,ty=R0[av]; P,N,M=z['P0'],z['N0'],z['M0']; s=(ty[M]==0)|(ty[M]==2)|((ty[M]==1)&(P[:,1]<1.5)); s&=np.abs(P[:,0])<.33; return P[s],N[s],z['BI0'][s],z['BW0'][s]
FIT={'packm':['m08','m09','m11','m20','m06'],'packf':['f01','f08','f17','f05']}
for k,L in FIT.items():
    s=k[-1]; oj=np.array(OJ[s]); nj=J[s]
    for av in L:
        SP,SN,SB,SW=surface(av); tr=cKDTree(SP)
        for lod in '01':
            P,N,c,B,W,tri=get(f'a_{k}{lod}'); ys=(nj[6][1]-nj[1][1])/(oj[5][1]-oj[1][1]); P=P.copy(); P[:,1]=(P[:,1]-oj[1][1])*ys+nj[1][1]+.012; back=SP[(np.abs(SP[:,0])<.1)&(SP[:,1]>1.05)&(SP[:,1]<1.35)][:,2].min(); body=P[:,2]<-.10; P[:,2]+=(back+.012)-(-.118); 
            for it in range(4):
                d,i=tr.query(P,k=6); wt=1/(d+.004); wt/=wt.sum(1,keepdims=True); n=(SN[i]*wt[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); q=(SP[i]*wt[...,None]).sum(1); sd=((P-q)*n).sum(1); off=.010; low=sd<off; strap=~body; P[low]+=n[low]*(off-sd[low])[:,None]; far=strap&(sd>.022)&(np.abs(P[:,0])>.05)&(P[:,2]>-.06); P[far]-=n[far]*(sd[far]-.018)[:,None]*.7
            d,i=tr.query(P); Bn=SB[i].copy(); Wn=SW[i].copy(); hard=body|(P[:,2]<back+.01); Bn[hard]=[3,2,0,0]; Wn[hard]=[.6,.4,0,0]; prop(f'{k}_{av}{lod}',P,N,c,Bn,Wn,tri)
H['packs']=FIT
# an apron cut from the front of the body
for s,ref in(('m',['m08','m11','m15','prof','m20','m07']),('f',['f01','f08','f07','f17'])):
    G=[surface(a) for a in ref]; X=np.linspace(-1,1,15); Yv=np.linspace(.52,1.36,20); P=np.zeros((20,15,3))
    for i,y in enumerate(Yv):
        wd=.21 if y<1.10 else .21-(y-1.10)/.26*.115
        for j,x in enumerate(X*wd):
            zz=[]
            for SP,*_ in G: q=SP[(np.abs(SP[:,0]-x)<.03)&(np.abs(SP[:,1]-y)<.04)&(SP[:,2]>-.02)]; zz.append(q[:,2].max() if len(q) else -.02)
            P[i,j]=[x,y,max(zz)]
    zz=P[...,2]; 
    for i in range(9): zz[8-i]=np.maximum(zz[8-i],zz[9-i]-.004)      # cloth hangs straight down from the belly
    for _ in range(2): z2=np.pad(zz,1,mode='edge'); zz=np.maximum(zz,(z2[:-2,1:-1]+z2[2:,1:-1]+z2[1:-1,:-2]+z2[1:-1,2:])/4)
    P[...,2]=zz+.012; n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True); n*=np.sign(n[...,2:])+(n[...,2:]==0); P=P.reshape(-1,3); n=n.reshape(-1,3); t=[]
    for i in range(19):
        for j in range(14): a=i*15+j; t+=[[a,a+1,a+16],[a,a+16,a+15]]
    B=np.zeros((len(P),4),int); W=np.zeros((len(P),4)); 
    for i,(x,y,_) in enumerate(P):
        if y>1.24: B[i]=[3,2,0,0]; W[i]=[.7,.3,0,0]
        elif y>1.08: B[i]=[2,1,0,0]; W[i]=[.6,.4,0,0]
        elif y>.92: B[i]=[1,0,0,0]; W[i]=[.6,.4,0,0]
        else: k=.5+.5*np.clip(x/.12,-1,1); a=np.clip((.92-y)/.2,0,1)*.62; B[i]=[0,16,20,0]; W[i]=[1-a,a*k,a*(1-k),0]
    c=np.tile([255,255,255,6],(len(P),1)); prop('apron'+s+'0',P,n,c,B,W,t); H['prop']['apron'+s+'1']=H['prop']['apron'+s+'0']
H['hand']={}
for s,r in(('m','m08'),('f','f07')):   # how the right hand lies: its middle, along the fingers, out of the palm
    z,ty=R0[r]; h=(np.isin(z['BI0'][:,0],[14,15]))&(ty[z['M0']]==0); P=z['P0'][h]; f=J[s][15]-J[s][14]; f/=np.linalg.norm(f); c=P.mean(0); u,_,v=np.linalg.svd(P-c); n=v[2]; n-=f*(n@f); n/=np.linalg.norm(n); tip=P[np.argsort(-(P-c)@f)[:30]].mean(0)-J[s][15]; n*=np.sign(tip@n) or 1; H['hand'][s]=[x.round(4).tolist() for x in(c,f,n)]; print('hand',s,H['hand'][s],'palm down?',n)
H['J']={s:J[s].round(4).tolist() for s in 'mf'}; H['n']=nv; H['pn']=pn
import zlib
def col(a,c):   # numbers side by side, only the difference to the last one, low bytes then high bytes: packs far tighter
    a=np.concatenate(a).reshape(-1,c); d=np.diff(a.astype(np.int32),axis=0,prepend=np.zeros((1,c),np.int32)).T.ravel(); d=d.astype(a.dtype); b=np.frombuffer(d.tobytes(),np.uint8).reshape(-1,a.itemsize).T; return b.tobytes()
def webp(a,q,s):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1'),'RGBA').resize((s,s),Image.LANCZOS); b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6,exact=True,alpha_quality=60); return b.getvalue()
hf=lambda a:np.dstack([a[...,:3],.5+.5*a[...,3]])
def write(fn,sb,sh,qb,qh):
    D=dict(H); parts=[]; names=[]
    raw=[]; lay=[]
    for k,T,c in(('pos',V['pos'],4),('nor',V['nor'],4),('uv',V['uv'],2),('bi',V['bi'],4),('bw',V['bw'],4),('idx',IX,1),('p_pos',PV['pos'],4),('p_nor',PV['nor'],4),('p_col',PV['col'],4),('p_bi',PV['bi'],4),('p_bw',PV['bw'],4),('p_idx',PI,1),('q',QB,72),('p',PB,3)):
        T=[x.reshape(len(x),-1) if c>1 else x.reshape(-1,1) for x in T]; b=col(T,c); lay.append([k,T[0].dtype.str[1:],c,len(b)//T[0].itemsize]); raw.append(b)
    z=zlib.compressobj(9,zlib.DEFLATED,-15); zz=z.compress(b''.join(raw))+z.flush(); print('shapes',sum(map(len,raw))//1000,'->',len(zz)//1000,'KB',{l[0]:len(zlib.compress(r,9))//1000 for l,r in zip(lay,raw)}); D['lay']=lay; parts=[zz]; names=['z']; geo=len(zz); a=1
    # keep every part on an even address
    for t in pics: parts.append(webp(hf(t['body']),qb,sb)); names.append('body')
    b=len(parts)
    for t in pics: parts.append(webp(hf(t['head']),qh,sh)); names.append('head')
    for t in pics:
        if 'x' in t: parts.append(webp(hf(t['x']),qh-4,sh)); names.append('x')
    D.update(order=names,sb=sb,sh=sh,len=[len(p) for p in parts]); hd=json.dumps(D,separators=(',',':')).encode(); hd+=b' '*((4-(4+len(hd))%4)%4); f=struct.pack('<I',len(hd))+hd+b''.join(parts); open(f'{out}/{fn}','wb').write(f); print(fn,round(len(f)/1e6,2),'MB  shapes+moves',round(geo/1e6,2),'bodies',round(sum(map(len,parts[a:b]))/1e6,2),'heads',round(sum(map(len,parts[b:]))/1e6,2))
write('folk_big.dbt',1024,512,80,84); write('folk_small.dbt',640,384,74,80)
