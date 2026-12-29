import json,sys,os,urllib.request,concurrent.futures as cf
R=[]
for k in sys.argv[1:]:
    b=json.load(open(f'mod/{k}.json'))['blend']['1k']['blend']; d=f'mod/{k}'; os.makedirs(d,exist_ok=True); R.append((b['url'],f'{d}/{k}.blend',b['size']))
    for p,v in b.get('include',{}).items():
        q=os.path.normpath(p)
        if q.startswith('..') or q.startswith('/'): continue
        R.append((v['url'],f'{d}/{q}',v['size']))
def go(r):
    u,o,s=r
    if os.path.exists(o) and os.path.getsize(o)==s: return 'have'
    os.makedirs(os.path.dirname(o),exist_ok=True); open(o,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=300).read()); return 'ok' if os.path.getsize(o)==s else 'BAD '+o
with cf.ThreadPoolExecutor(8) as e: print({x for x in e.map(go,R)},len(R))
