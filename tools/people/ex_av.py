# scanned person -> plain arrays (y up, facing +z): two levels of detail, 24 bones
import bpy,sys,os,glob,math
import numpy as np
A=sys.argv[sys.argv.index('--')+1:]; R=A[0]; O=A[1]
BN=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','L Finger1','R Clavicle','R UpperArm','R Forearm','R Hand','R Finger1','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']
def home(n):
    n=n.replace('Bip01','').strip()
    if n in BN: return BN.index(n)
    for s in 'LR':
        if n.startswith(s+' Finger'): return BN.index(s+' Hand') if n[8:].startswith('0') and len(n)>8 else BN.index(s+' Finger1')
    return 0 if n in('','Footsteps') else 5
Y=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
for name in A[2:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); f=[x for x in glob.glob(f'{R}/{name}/Export/*.fbx') if 'facial' not in x][0]; bpy.ops.import_scene.fbx(filepath=f,use_anim=False)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; ms=[o for o in bpy.data.objects if o.type=='MESH']; W=np.array(arm.matrix_world); J=[];Q=[]
    for b in BN:
        x=arm.data.bones['Bip01 '+b]; M=W@np.array(x.matrix_local); J.append(Y@M[:3,3]); q=M[:3,:3]; Q.append(Y@(q/np.linalg.norm(q,axis=0)))
    out={'J':np.array(J),'R':np.array(Q)}
    for lod,ratio in ((0,1),(1,.2)):
        P=[];N=[];UV=[];MT=[];BI=[];BW=[];I=[];base=0;mats=[]
        for o in ms:
            o.data.materials.update() if hasattr(o.data.materials,'update') else None
            for m in list(o.modifiers): 
                if m.type=='ARMATURE': m.show_viewport=False
            for m in list(o.modifiers):
                if m.type=='DECIMATE': o.modifiers.remove(m)
            if lod: d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio
            dg=bpy.context.evaluated_depsgraph_get(); dg.update(); e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); nv=len(me.vertices); w=np.zeros((nv,24)); gi=[home(g.name) for g in o.vertex_groups]
            for v in me.vertices:
                for g in v.groups: w[v.index,gi[g.group]]+=g.weight
            mw=np.array(o.matrix_world); co=np.empty(nv*3); me.vertices.foreach_get('co',co); co=(co.reshape(-1,3)@mw[:3,:3].T+mw[:3,3])@Y.T; nm=np.linalg.inv(mw[:3,:3]).T; uv=me.uv_layers.active.data; ln=me.corner_normals; seen={}
            for t in me.loop_triangles:
                mi=t.material_index
                for l in t.loops:
                    vi=me.loops[l].vertex_index; u=uv[l].uv; n=ln[l].vector; key=(vi,round(u[0],4),round(u[1],4),mi,round(n[0],1),round(n[1],1),round(n[2],1)) if not lod else (vi,round(u[0],3),round(u[1],3),mi)
                    k=seen.get(key)
                    if k is None:
                        k=seen[key]=len(P); P.append(co[vi]); a=Y@(nm@np.array(n)); N.append(a/np.linalg.norm(a)); UV.append((u[0],u[1])); MT.append(len(mats)+mi); s=np.argsort(-w[vi])[:4]; ww=w[vi][s]; BI.append(s); BW.append(ww/max(1e-6,ww.sum()))
                    I.append(k)
            mats+=[m.name.lower() for m in o.data.materials]; e.to_mesh_clear()
        out.update({f'P{lod}':np.array(P,np.float32),f'N{lod}':np.array(N,np.float32),f'UV{lod}':np.array(UV,np.float32),f'M{lod}':np.array(MT),f'BI{lod}':np.array(BI),f'BW{lod}':np.array(BW,np.float32),f'I{lod}':np.array(I)}); print('AV',name,lod,len(P),len(I)//3,mats)
    out['mats']=np.array(mats); np.savez(f'{O}/{name}.npz',**out)
