import json,sys,os,urllib.request,urllib.parse,concurrent.futures as cf
T=[x for x in json.load(open('rb.json'))['tree'] if x['type']=='blob']; W=dict(a.split('=') for a in sys.argv[2:]) if len(sys.argv)>2 else {}
names=sys.argv[1].split(','); R=[]
for x in T:
    p=x['path']
    if p.startswith('Assets/Avatars/') and p.split('/')[3] in names and (('/Export/' in p and p.lower().endswith('.fbx') and 'facial' not in p.lower()) or ('/Textures/' in p and any(k in p.lower() for k in ('_color','_normal','_opacity')))): R.append((p,x['size']))
def go(r):
    p,s=r; o='rbx/'+'/'.join(p.split('/')[3:]); 
    if os.path.exists(o) and os.path.getsize(o)==s: return 0
    os.makedirs(os.path.dirname(o),exist_ok=True); b=urllib.request.urlopen(urllib.request.Request('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'+urllib.parse.quote(p),headers={'User-Agent':'Mozilla/5.0'}),timeout=300).read(); open(o,'wb').write(b); return len(b)
with cf.ThreadPoolExecutor(8) as e: print(len(R),'files',sum(e.map(go,R))/1e6,'MB')
