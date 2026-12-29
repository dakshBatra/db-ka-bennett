# one leaf-sheet cell: a branch put together from scanned twigs. usage: -- out.png spec.json
import bpy,sys,math,json,os
import numpy as np
from mathutils import Vector,Matrix,Euler
A=sys.argv[sys.argv.index('--')+1:]; out=A[0]; J=json.loads(A[1]); MD=A[2]; rs=np.random.default_rng(J.get('seed',3))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
src={}
for g,(k,names) in J['src'].items():
    f=f'{MD}/{k}/{k}.blend'
    with bpy.data.libraries.load(f,link=False) as (a,b): b.objects=[n for n in a.objects if any(n.startswith(k+q) for q in names)]
    L=[]
    for o in b.objects:
        if o is None or o.type!='MESH' or not len(o.data.polygons): continue
        n=len(o.data.vertices); v=np.empty(n*3); o.data.vertices.foreach_get('co',v); v=v.reshape(-1,3); c=v.mean(0); far=v[np.linalg.norm(v,axis=1).argmax()]; d=(c/np.linalg.norm(c)+far/np.linalg.norm(far)); d/=np.linalg.norm(d); L.append((o,Vector(d),float(np.percentile(np.linalg.norm(v,axis=1),97))))
    src[g]=L; print('SRC',g,[(o.name,[round(x,2) for x in d],round(r,2)) for o,d,r in L])
S.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences
try: pr.compute_device_type='METAL'; pr.get_devices(); [setattr(d,'use',True) for d in pr.devices]; S.cycles.device='GPU'
except Exception as e: print(e)
S.cycles.samples=64; S.cycles.use_denoising=False; S.cycles.max_bounces=5; S.cycles.transparent_max_bounces=48; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.resolution_x=S.render.resolution_y=1024; S.cycles.filter_width=1.0
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; bg=[n for n in W.node_tree.nodes if n.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=J.get('light',1.15)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=2; cam.location=(0,-10,0); cam.rotation_euler=(math.pi/2,0,0)
bark=bpy.data.materials.new('bk'); bark.use_nodes=True; [n for n in bark.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0].inputs[0].default_value=(*J.get('bark',[.075,.055,.038]),1)
def tube(P,r0,r1):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=2; s=c.splines.new('NURBS'); s.points.add(len(P)-1); s.use_endpoint_u=True; s.order_u=3
    for i,p in enumerate(P): s.points[i].co=(*p,1); s.points[i].radius=r0+(r1-r0)*i/(len(P)-1)
    c.materials.append(bark); S.collection.objects.link(bpy.data.objects.new('t',c))
def put(g,p,d,size,roll=None):
    L=src[g]; o,a,r=L[rs.integers(len(L))]; q=a.rotation_difference(Vector(d).normalized()); R=Matrix.Rotation(rs.uniform(0,6.28) if roll is None else roll,3,Vector(d).normalized()); k=size/r; n=bpy.data.objects.new('i',o.data); n.matrix_world=Matrix.Translation(Vector(p))@(R@q.to_matrix()).to_4x4()@Matrix.Scale(k,4); S.collection.objects.link(n)
w=J.get('weights') or {g:1 for g in src}; G=list(w); pw=np.array([w[g] for g in G],float); pw/=pw.sum(); pick=lambda:G[rs.choice(len(G),p=pw)]
root=np.array(J.get('root',[0,0,-.93])); up=J.get('up',1)
if J['kind']=='branch':
    n=J.get('n',7); fan=math.radians(J.get('fan',74)); reach=J.get('reach',1.35)
    for i in range(n):
        a=(-1+2*(i+.5)/n)*fan+rs.normal()*.07; L=reach*(1-.30*abs(a/fan)**2)*rs.uniform(.86,1.05); dy=rs.uniform(-.28,.28); d0=np.array([math.sin(a),dy,math.cos(a)*up]); P=[root]; bend=rs.normal()*.10
        for t in np.linspace(.2,1,6): P.append(root+d0*L*t*.86+np.array([math.cos(a)*bend*t*t,0,-J.get('droop',.10)*t*t*up*abs(math.sin(a))]))
        tube(P,J.get('tw',.0095),.003); P=np.array(P)
        m=J.get('m',11)
        for j in range(m):
            t=J.get('from',.28)+(1-J.get('from',.28))*(j+rs.uniform(.2,.8))/m; x=t*(len(P)-1); k=min(int(x),len(P)-2); p=P[k]+(P[k+1]-P[k])*(x-k); dr=P[k+1]-P[k]; dr/=np.linalg.norm(dr); s=(-1)**j; side=np.array([dr[2],0,-dr[0]])*s; dd=dr*(.75 if t<.9 else 1.4)+side*rs.uniform(.5,1.15)*(1 if t<.92 else .2)+np.array([0,rs.normal()*.5,-J.get('hang',0)]); dd/=np.linalg.norm(dd); sz=J['size']*rs.uniform(.75,1.15); g=pick(); put(g,p,dd,sz*J.get('scale',{}).get(g,1))
elif J['kind']=='clump':
    for i in range(J['n']):
        x=(i+.5)/J['n']*2-1; x=x*J.get('spread',.55)+rs.normal()*.04; g=pick(); put(g,[x,rs.uniform(-.3,.3),-.99],[x*J.get('lean',.35)+rs.normal()*.05,rs.normal()*.06,1],J['size']*rs.uniform(.75,1.1)*(1-.25*abs(x))*J.get('scale',{}).get(g,1))
elif J['kind']=='ball':
    for i in range(J['n']):
        a=rs.uniform(-1.5,1.5); r=math.sqrt(rs.uniform(.02,1)); p=np.array([math.sin(a)*r*.78,rs.uniform(-.5,.35),-.93+max(.05,math.cos(a)*r)*1.35]); d=p-root+np.array([0,-.35,.1]); g=pick(); d/=np.linalg.norm(d); put(g,p-d*J['size']*.6,d,J['size']*rs.uniform(.8,1.15)*J.get('scale',{}).get(g,1))
S.render.filepath=out; bpy.ops.render.render(write_still=True); print('DONE',out)
