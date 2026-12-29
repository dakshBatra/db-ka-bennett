import json,sys,os,urllib.request
os.makedirs('hdr',exist_ok=True)
for k in sys.argv[1:]:
    q=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=300).read()
    try: d=json.loads(q('https://api.polyhaven.com/files/'+k)); u=d['hdri']['4k']['hdr']['url']; open(f'hdr/{k}.hdr','wb').write(q(u)); print(k,os.path.getsize(f'hdr/{k}.hdr')//1000,'KB')
    except Exception as e: print('ERR',k,e)
