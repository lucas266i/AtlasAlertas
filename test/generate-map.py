# Natural Earth via world-atlas (public domain geographic data).
# Run with the downloaded world-atlas countries-110m.json and iso_3166-1.json.
import json,sys,math
from pathlib import Path
top=json.load(open(sys.argv[1])); iso=json.load(open(sys.argv[2]))['3166-1']
lookup={x['numeric']:x for x in iso}; bycode={x['alpha_2']:{'name':x['name'],'official':x.get('official_name',x['name'])} for x in iso}
sc=top['transform']['scale']; tr=top['transform']['translate']; arcs=[]
for a in top['arcs']:
    x=y=0; pts=[]
    for dx,dy in a:
        x+=dx;y+=dy; pts.append((tr[0]+x*sc[0],tr[1]+y*sc[1]))
    arcs.append(pts)
def ring(indices):
    pts=[]
    for i in indices:
        a=arcs[i] if i>=0 else list(reversed(arcs[~i]))
        pts.extend(a if not pts else a[1:])
    return pts
def projection(pt):
    lon,lat=pt
    return ((lon+180)*2.8,(84-lat)*2.8)
def clip(poly, bound, keep_greater):
    if not poly:return []
    def inside(p):return p[0]>=bound if keep_greater else p[0]<=bound
    def cross(a,b):
        if a[0]==b[0]:return (bound,a[1])
        t=(bound-a[0])/(b[0]-a[0])
        return (bound,a[1]+t*(b[1]-a[1]))
    out=[];prev=poly[-1]
    for curr in poly:
        if inside(curr):
            if not inside(prev):out.append(cross(prev,curr))
            out.append(curr)
        elif inside(prev):out.append(cross(prev,curr))
        prev=curr
    return out
def wrap_ring(points):
    if not points:return []
    out=[points[0]]
    for lon,lat in points[1:]:
        prev=out[-1][0]
        while lon-prev>180:lon-=360
        while lon-prev<-180:lon+=360
        out.append((lon,lat))
    result=[]
    for shift in [-720,-360,0,360,720]:
        ring=clip(clip([(x+shift,y) for x,y in out],-180,True),180,False)
        if len(ring)>2:result.append(ring)
    return result
def path(points):
    p=[projection(p) for p in points]
    return 'M'+'L'.join(f'{x:.1f},{y:.1f}' for x,y in p)+'Z'
shapes=[]
for g in top['objects']['countries']['geometries']:
    if g.get('properties',{}).get('name')=='Antarctica':continue
    polys=[g['arcs']] if g['type']=='Polygon' else g['arcs']
    rings=[part for p in polys for r in p for part in wrap_ring(ring(r))]
    if not rings:continue
    main=max(rings,key=lambda p:abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))))
    center=projection((sum(x for x,y in main)/len(main),sum(y for x,y in main)/len(main)))
    code=lookup.get(str(g.get('id','')).zfill(3),{}).get('alpha_2')
    if not code and g.get('properties',{}).get('name')=='Kosovo':code='XK';bycode['XK']={'name':'Kosovo','official':'Kosovo'}
    shapes.append({'id':code or '', 'name':g.get('properties',{}).get('name',''), 'd':''.join(path(r) for r in rings), 'x':round(center[0],1),'y':round(center[1],1)})
Path('AtlasAlertas/public/world.json').write_text(json.dumps({'countries':shapes},ensure_ascii=False,separators=(',',':')))
Path('AtlasAlertas/lib/countries.json').write_text(json.dumps(bycode,ensure_ascii=False,separators=(',',':')))
