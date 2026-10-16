# Measure every action's leg swing, hip height and lean to find locomotion loops; writes gait.json (dev/refs/2b-rip/README.md)
import bpy, json
a=bpy.data.objects['2BRip_Rig']; sc=bpy.context.scene
if not a.animation_data: a.animation_data_create()
P=a.pose.bones; out=[]
for act in bpy.data.actions:
    a.animation_data.action=act
    if act.slots: a.animation_data.action_slot=act.slots[0]
    f0,f1=act.frame_range; N=16; L=[];R=[];H=[];S=[]
    for i in range(N):
        f=f0+(f1-f0)*i/(N-1); sc.frame_set(int(f),subframe=f%1)
        hip=P['bone000'].head; l=P['bone017'].head; r=P['bone021'].head; hd=P['bone005'].head
        L.append(l.y-hip.y); R.append(r.y-hip.y); H.append(hip.z); S.append(hd.y-hip.y)
    out.append(dict(n=act.name[7:11],len=round(f1-f0,1),L=[round(x,3) for x in L],R=[round(x,3) for x in R],H=[round(x,3) for x in H],S=[round(x,3) for x in S]))
json.dump(out,open('gait.json','w')); print('done')
