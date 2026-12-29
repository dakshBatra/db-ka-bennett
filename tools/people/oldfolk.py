import numpy as np,struct,json
def load(p='oldfolk.dbt'):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+n]); o=4+n; R={}
    for k,l in zip(H['order'],H['len']): R[k]=np.frombuffer(b[o:o+l],np.uint8); o+=l
    N=H['n']; cut=lambda k,t,c: np.frombuffer(R[k].tobytes(),t).reshape(c,N).T
    return H,dict(pos=cut('pos','<i2',3)/32767*2,nor=cut('nor','i1',4),col=cut('col','u1',4),bi=cut('bi','u1',4),bw=cut('bw','u1',4)),np.frombuffer(R['idx'].tobytes(),'<u2')
if __name__=='__main__':
    H,A,I=load(); print({k:v for k,v in H.items() if k not in('mesh','len')}.__repr__()[:900])
    for k,(v0,nv,i0,ni) in H['mesh'].items():
        if k[0] in 'ah' : p=A['pos'][v0:v0+nv]; print(k,nv,ni//3,p.min(0).round(3),p.max(0).round(3),np.unique(A['col'][v0:v0+nv,3]),np.unique(A['bi'][v0:v0+nv]))
