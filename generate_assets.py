"""Shared geometry for the avian explorer. Run with Python or Blender's Python.
No third-party dependencies for mesh generation. Coordinates are Three.js Y-up.
"""
import json, math, pathlib
from math import sin, cos, pi, sqrt, exp
ROOT=pathlib.Path(__file__).resolve().parent

def mesh_grid(n,k,fn,closed=False):
    p=[]; uv=[]; c=[]; faces=[]
    for i in range(n+1):
        for j in range(k+1):
            a,b=i/n,j/k
            v,col=fn(a,b)
            p.extend(round(x,6) for x in v); uv.extend((round(a,5),round(b,5))); c.extend(round(x,5) for x in col)
            if i<n and j<k:
                h=i*(k+1)+j; faces.extend((h,h+k+1,h+1,h+1,h+k+1,h+k+2))
    return dict(position=p,uv=uv,color=c,index=faces)

def linear(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4

def feather(layer):
    # Representative broad-winged bird: primaries have narrow leading vanes,
    # secondaries broader rounded ends; coverts are shorter and more symmetric.
    def f(t,b):
        v=b*2-1; a=abs(v)
        power=(.58,.50,.66)[layer]
        env=max(.00015,sin(pi*t))**power*(1-(.12,.22,.04)[layer]*t)
        side=((.80,1.14),(.53,1.36),(.88,1.04))[layer][v>=0]
        notch=1-(.075 if layer==1 else .025)*exp(-((t-.81)/.085)**2)*max(0,-v)**5
        edge=1-.024*a**7*(.5+.5*sin(t*220+layer))
        centre=.10*sin(pi*t)*t
        y=v*env*side*notch*edge+centre
        z=.15*(1-v*v)*sin(pi*t)-.20*t*t+.018*sin(t*180-14*a)*a**1.6
        barb=.038*sin(t*440-36*a)+.020*sin(t*211-14*a)
        band=.065*sin(t*24+layer*1.7)+.027*cos(t*64+layer)
        shade=max(.16,min(.95,.77-.23*t-.16*a+barb+band))
        base=(.68,.58,.47) if layer!=2 else (.80,.70,.57)
        col=tuple(linear(min(.99,x*shade+.11)) for x in base)
        return (t,y,z),col
    return mesh_grid(128,24,f)

def bone(style):
    # Unit length; radius scaled separately. Articular ends taper to closed tips.
    def f(t,b):
        q=b*2*pi; cap=min(1,sqrt(max(.000001,min(t,1-t)/.045)))
        if style=='humerus':
            rad=.70+.72*exp(-((t-.10)/.105)**2)+.49*exp(-((t-.90)/.095)**2)
            crest=.50*exp(-((t-.18)/.11)**2)*max(0,cos(q-.9))**4
        elif style=='ulna':
            rad=.72+.36*exp(-((t-.09)/.09)**2)+.40*exp(-((t-.92)/.10)**2);crest=.12*exp(-((t-.12)/.1)**2)*max(0,cos(q))
        else:
            rad=.66+.34*exp(-((t-.08)/.10)**2)+.39*exp(-((t-.92)/.10)**2);crest=0
        r=(rad+crest)*cap*(1+.025*cos(q*3+t*14)+.018*sin(q*7+t*28))
        return (t,cos(q)*r,sin(q)*r),(1,1,1)
    # Reverse the triangle winding for outward bone normals.
    m=mesh_grid(64,36,f)
    m['index']=[v for i in range(0,len(m['index']),3) for v in (m['index'][i],m['index'][i+2],m['index'][i+1])]
    return m

def muscle():
    def f(t,b):
        theta=pi*t; q=2*pi*b; y=cos(theta); rad=sin(theta)**1.12
        # Ridges represent fascicle bundles; smoothly fade at the tapered ends.
        r=rad*(1+.055*cos(12*q+2.1*y)*sin(theta)**2+.018*cos(24*q-3*y))
        return (cos(q)*r,y,sin(q)*r*.91),(1,1,1)
    m=mesh_grid(84,64,f)
    # UVs must follow the existing longitudinal muscle texture.
    m['uv']=[v for i in range(0,len(m['uv']),2) for v in (m['uv'][i+1],1-m['uv'][i])]
    # theta travels top to bottom, q increasing. Orient normals outward.
    m['index']=[v for i in range(0,len(m['index']),3) for v in (m['index'][i],m['index'][i+2],m['index'][i+1])]
    return m

def heart():
    def f(t,b):
        q=b*2*pi; y=cos(pi*t); r=sin(pi*t)*(1+.29*y)
        # Broad base, tapered apex, gentle interventricular groove.
        groove=1-.08*exp(-((sin(q-.4))/.17)**2)*sin(pi*t)**2
        x=cos(q)*r*groove+.19*(1-y)*.5
        z=sin(q)*r*.82*groove
        return (x,y,z),(1,1,1)
    m=mesh_grid(70,48,f)
    m['index']=[v for i in range(0,len(m['index']),3) for v in (m['index'][i],m['index'][i+2],m['index'][i+1])]
    return m

def build():
    return {**{f'feather_{i}':feather(i) for i in range(3)}, **{f'bone_{x}':bone(x) for x in ('humerus','ulna','slender')},'muscle':muscle(),'heart':heart()}

if __name__=='__main__':
    assets=build(); (ROOT/'mesh_assets.json').write_text(json.dumps(assets,separators=(',',':')))
    print('Created',len(assets),'asset meshes')
