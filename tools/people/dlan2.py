import json,os,urllib.request,urllib.parse
D='../reels-tools/bennett-walk-work/get/'
T=[x['path'] for x in json.load(open(D+'rb.json'))['tree'] if 'nimation' in x['path'] and x['path'].endswith('.fbx')]
for s in 'mf':
    for k in('idle_dust_01','crouch_in','crouch_out','gestic_talk_angry_01'):
        p=[p for p in T if p.endswith(f'{s}_{k}.max.fbx')]; p=sorted(p,key=lambda x:'_static' not in x)[0]; o=D+'anim/'+p.split('/')[-1]
        b=urllib.request.urlopen(urllib.request.Request('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'+urllib.parse.quote(p),headers={'User-Agent':'Mozilla/5.0'}),timeout=120).read(); open(o,'wb').write(b); print(p,len(b))
