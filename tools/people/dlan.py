import json,sys,os,urllib.request,urllib.parse,concurrent.futures as cf
T=[x['path'] for x in json.load(open('rb.json'))['tree'] if x['type']=='blob' and 'Animations' in x['path'] and x['path'].endswith('.fbx')]
ST=['idle_neutral_01','idle_neutral_03','idle_breathe_01','idle_look_around_01','idle_waiting_01','cell_phone_textmessage','cell_phone_talk_01','gestic_talk_neutral_01','gestic_talk_excited_01','gestic_talk_relaxed_01','gestic_listen_accept_01','gestic_laugh_loud','sit_chair_idle_neutral_01','sit_chair_breathe_01','sit_chair_idle_look_around','sit_chair_gestic_shrug_01','sit_table_idle_neutral_01','sit_chair_idle_relaxed_01','work_table','work_mid','wave_01','dancing_cool','dancing_neutral','dancing_silly','take_picture','cheer_01','claphands_01','drink_drinking','idle_nervous_01','documents_check','hold_bag_idle_01','crouch_idle']
MV=['walk_neutral','walk_neutral_01','walk_cool_01','walk_stroll_01','walk_fast_01','walk_self-assured','run_neutral','run_neutral_01','run_fast_01','run_slow_01','run_start']
R=[]
for s in 'mf':
    for k in ST: R+=[p for p in T if p.endswith(f'_static/{s}_{k}.max.fbx')]
    for k in MV: R+=[p for p in T if p.endswith(f'_xy/{s}_{k}.max.fbx')]
def go(p):
    o='anim/'+p.split('/')[-1]
    if not os.path.exists(o): b=urllib.request.urlopen(urllib.request.Request('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'+urllib.parse.quote(p),headers={'User-Agent':'Mozilla/5.0'}),timeout=120).read(); open(o,'wb').write(b)
    return os.path.getsize(o)
os.makedirs('anim',exist_ok=True)
with cf.ThreadPoolExecutor(8) as e: print(len(R),sum(e.map(go,R))/1e6,'MB')
