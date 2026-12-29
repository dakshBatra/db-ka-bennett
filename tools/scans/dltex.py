import json,sys,urllib.request,os,concurrent.futures as cf
UA={'User-Agent':'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
def one(a):
    try:
        f=json.loads(get('https://api.polyhaven.com/files/'+a)); out=[]
        for k,n in (('Diffuse','d'),('Displacement','h')):
            if k not in f: out.append('no '+k); continue
            e=f[k]['1k']; u=(e.get('jpg') or e.get('png'))['url']; p=f'tex/{a}_{n}.'+u.rsplit('.',1)[1]
            if not os.path.exists(p): open(p,'wb').write(get(u))
        return a,out
    except Exception as e: return a,repr(e)
L=sys.argv[1:]
with cf.ThreadPoolExecutor(10) as ex:
    for r in ex.map(one,L):
        if r[1]: print(r)
