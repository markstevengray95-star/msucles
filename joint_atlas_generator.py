"""Generate static teaching joint meshes without Three.js or Blender.

The same schema is accepted by build_joints_in_blender.py.
Coordinates: x horizontal, y superior, z anterior. Default pose: 40 degrees.
These are representative one-plane anatomy models, not clinical reconstructions.
"""
import math

JOINTS = {
    "elbow": ("Elbow - hinge joint", "Humerus", "Radius", "Ulna", "Biceps brachii", "Triceps brachii", 2.6, 2.65, .24),
    "knee": ("Knee - modified hinge joint", "Femur", "Tibia", "Fibula", "Hamstrings", "Quadriceps", 3.0, 2.85, .30),
    "shoulder": ("Shoulder - ball and socket", "Scapula and clavicle", "Humerus", None, "Anterior deltoid", "Posterior deltoid", 1.8, 2.65, .26),
    "hip": ("Hip - ball and socket", "Pelvis", "Femur", None, "Iliopsoas", "Gluteus maximus", 1.9, 3.0, .31),
}
BONE, CART, TENDON, LIG, MUSCLE = 0xe3d0ac, 0x91c8cc, 0xd8bd98, 0xc5ab84, 0xad5147

def add(a,b): return tuple(x+y for x,y in zip(a,b))
def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def mul(a,s): return tuple(x*s for x in a)
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a): return math.sqrt(sum(x*x for x in a))
def unit(a): return mul(a,1/norm(a))
def mix(a,b,t): return add(a,mul(sub(b,a),t))

def loft(name,a,b,radius,color,steps=24,sides=24,flatten=1.0):
    """Closed tapered tube; stable frame and correctly wound triangles."""
    axis=unit(sub(b,a))
    side=unit(cross((0,0,1) if abs(axis[2])<.9 else (0,1,0),axis))
    front=cross(axis,side)
    p,uv,idx=[],[],[]
    for i in range(steps+1):
        t=i/steps
        centre=mix(a,b,t)
        r=max(.0001,radius(t))
        for j in range(sides+1):
            phi=j/sides*2*math.pi
            q=add(centre,add(mul(side,r*math.cos(phi)),mul(front,r*flatten*math.sin(phi))))
            p.extend(q);uv.extend((j/sides,t))
            if i<steps and j<sides:
                k=i*(sides+1)+j
                idx.extend((k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1))
    for i,centre in ((0,a),(steps,b)):
        c=len(p)//3;p.extend(centre);uv.extend((.5,i/steps))
        for j in range(sides):
            k=i*(sides+1)+j
            idx.extend((c,k+1,k) if i==0 else (c,k,k+1))
    return {"name":name,"position":p,"uv":uv,"index":idx,"color":color}

def ellipsoid(name,centre,scale,color):
    a=add(centre,(0,-scale[1],0));b=add(centre,(0,scale[1],0))
    return loft(name,a,b,lambda t:scale[0]*math.sqrt(max(0,1-(2*t-1)**2)),color,flatten=scale[2]/scale[0])

def generate_joint(kind,angle=40):
    if kind not in JOINTS:
        raise ValueError("Unknown joint")
    title,prox,dist,secondary,flex,ext,A,L,r=JOINTS[kind]
    theta=math.radians(angle)
    def rot(p):
        x,y,z=p
        return (x*math.cos(theta)-y*math.sin(theta),x*math.sin(theta)+y*math.cos(theta),z)
    parts=[]
    def bone(name,a,b,radius):
        parts.append(loft(name,a,b,lambda t:radius*(.76+.64*abs(2*t-1)**3)*min(1,.15+math.sin(math.pi*t)*9),BONE,32,24,.88))
    def sphere(name,centre,scale,color): parts.append(ellipsoid(name,centre,scale,color))
    def link(name,a,b,radius,color): parts.append(loft(name,a,b,lambda t:radius,color,4,16))
    ball=kind in ("shoulder","hip")
    if ball:
        if kind=="shoulder":
            sphere("Scapula",(-1.08,.14,-.18),(1.05,.64,.14),BONE)
            link("Clavicle",(-1.85,.48,-.18),(-.13,.29,-.04),.12,BONE)
        else:
            sphere("Ilium",(-1.07,.37,-.22),(1.05,.87,.38),BONE)
            link("Ischium",(-1.52,.20,.02),(-.35,-.39,0),.20,BONE)
        sphere("Socket cartilage",(-.12,0,0),(r*.75,r*1.17,r*1.10),CART)
        sphere("Bone head",rot((.12,0,0)),(r*.96,r,r),BONE)
        bone(dist,rot((.18,0,0)),rot((L,0,0)),r*.82)
    else:
        bone(prox,(-A,0,0),(-.12,0,0),r)
        for z in (-r*.52,r*.52):
            sphere("Proximal condyle",(-.15,0,z),(r*.84,r*.95,r*.70),BONE)
            sphere("Articular cartilage",(0,0,z),(r*.55,r*.91,r*.65),CART)
            sphere("Distal articular surface",rot((.12,0,z)),(r*.80,r*.81,r*.70),BONE)
        bone(dist,rot((.12,0,-r*.36)),rot((L,0,-r*.36)),r*.81)
        bone(secondary,rot((.16,-r*.12,r*.70)),rot((L-.03,-r*.08,r*.70)),r*.48)
        if kind=="knee":
            sphere("Patella",rot((.18,-r*1.12,0)),(.19,.16,.27),BONE)
    for side,name in ((1,flex),(-1,ext)):
        a=(-A*(.84 if side==1 else .81),side*.42,.17)
        b=rot((min(L*.28,.68) if side==1 else min(L*.32,.76),side*.28,.17))
        p=add(a,(.09,0,0))
        rest=max(.5,(-p[0]-.40)*.87)
        length=rest*(1+(-.30 if side==1 else .16)*min(1,theta/(math.pi*5/6)))
        q=add(p,(length,0,0))
        bulge=r*.69*math.sqrt(rest/length)
        parts.append(loft(name,p,q,lambda t:bulge*math.sin(math.pi*t)**.65,MUSCLE,32,24,.83))
        guide=(-.10*math.cos(theta/2)-side*.42*math.sin(theta/2),-.10*math.sin(theta/2)+side*.42*math.cos(theta/2),.17)
        link(name+" proximal tendon",a,p,r*.20,TENDON)
        link(name+" tendon",q,guide,r*.19,TENDON)
        link(name+" insertion",guide,b,r*.19,TENDON)
    for z in (-r*.74,r*.74):
        link("Capsular ligament" if ball else "Collateral ligament",(-r*.48,0,z),rot((r*.53,0,z)),.045,LIG)
    return {"schema":1,"muscles":[{"id":kind,"name":title,"depth":"joint","parts":parts}]}

if __name__ == "__main__":
    import json,sys
    if len(sys.argv)!=2 or sys.argv[1] not in JOINTS:
        raise SystemExit("Usage: python joint_atlas_generator.py elbow|knee|shoulder|hip")
    print(json.dumps(generate_joint(sys.argv[1]),allow_nan=False,separators=(",",":")))
