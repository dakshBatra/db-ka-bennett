# recorded motion -> turn of every bone away from the standing T pose, 15 pictures a second
import bpy,sys,os,math
import numpy as np
from mathutils import Matrix
A=sys.argv[sys.argv.index('--')+1:]; O=A[0]; REF={'m':np.load(A[1]),'f':np.load(A[2])}
BN=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','L Finger1','R Clavicle','R UpperArm','R Forearm','R Hand','R Finger1','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']
Y=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
for f in A[3:]:
    n=os.path.basename(f).replace('.max.fbx','')
    if os.path.exists(f'{O}/{n}.npz'): continue
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f); arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; S=bpy.context.scene; a=arm.animation_data.action; f0,f1=a.frame_range; fps=S.render.fps/S.render.fps_base; R0=REF[n[0]]['R']; J0=REF[n[0]]['J'][0]; q=[];p=[];k=0
        while f0+k*fps/15<=f1+1e-3:
            fr=f0+k*fps/15; S.frame_set(int(fr),subframe=fr-int(fr)); W=np.array(arm.matrix_world); row=[]
            for i,b in enumerate(BN):
                M=W@np.array(arm.pose.bones['Bip01 '+b].matrix); m=M[:3,:3]; m=Y@(m/np.linalg.norm(m,axis=0)); d=m@R0[i].T; Qd=Matrix(d.tolist()).to_quaternion(); row.append([Qd.x,Qd.y,Qd.z,Qd.w])
                if i==0: p.append(Y@M[:3,3]-J0)
            q.append(row); k+=1
        np.savez(f'{O}/{n}.npz',q=np.array(q),p=np.array(p)); P=np.array(p); print('AN',n,k,'fps',fps,'move',(P[-1]-P[0]).round(2),'h',P[:,1].mean().round(3))
    except Exception as e: print('ERR',n,repr(e)[:200])
