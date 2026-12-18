import math,json,sys
from pathlib import Path
def read(name):return json.loads(Path('raw/'+name+'.json').read_text())
from collections import defaultdict
from pins import signals,ball1,ball2
import csv
def rules():return json.loads(Path('constraints.yaml').read_text(encoding='utf8'))
def extract_path(raw,n,a,b,sk):
    """A single unbranched edge chain only. Even a split collinear spur must be rejected."""
    if a not in raw['pads'] or b not in raw['pads'] or any(raw['pads'][q][0]!=n for q in (a,b)):
        raise ValueError('Missing endpoint or wrong ball net '+n)
    edges=defaultdict(list);sums={'F.Cu':0,'B.Cu':0}
    for name,l,x,y,u,v,w in raw['tracks']:
        if name!=n:continue
        if l not in sums:raise ValueError('unsupported inner route')
        if not math.isclose(w,sk['width_mm'],abs_tol=2e-6):raise ValueError('Width assumption stale')
        s,t=(l,x,y),(l,u,v)
        edges[s].append(t);edges[t].append(s);sums[l]+=math.hypot(u-x,v-y)
    count=0
    for name,x,y,h in raw['vias']:
        if name!=n:continue
        count+=1
        s,t=('F.Cu',x,y),('B.Cu',x,y)
        edges[s].append(t);edges[t].append(s)
    endpoints={('F.Cu',*raw['pads'][q][1:3]) for q in (a,b)}
    if not edges or {p for p in edges if len(edges[p])==1}!=endpoints or any(len(adj)>2 for adj in edges.values()):
        raise ValueError('Branch, open, missing route or loop '+n)
    todo=[next(iter(endpoints))];seen=set()
    while todo:
        q=todo.pop()
        if q in seen:continue
        seen.add(q);todo.extend(edges[q])
    if len(seen)!=len(edges):raise ValueError('Disconnected '+n)
    flat=sum(sums.values());via=count*sk['via_mm']
    ps=sum(length*sk['ps_per_mm'][layer] for layer,length in sums.items())+via*sk['via_ps_per_mm']
    return dict(net=n,source_pin=a,sink_pin=b,F_mm=sums['F.Cu'],In1_mm=0,In2_mm=0,In3_mm=0,In4_mm=0,B_mm=sums['B.Cu'],vias=count,via_mm=via,planar_mm=flat,total_mm=flat+via,flight_ps=ps,connection='CONNECTED')
def judge(rows,limit,cfg):
    clk=[r for r in rows if r['net'].startswith('DQS')]
    dat=[r for r in rows if r not in clk]
    ref=sum(r['flight_ps'] for r in clk)/2
    for r in rows:
        def worst(group,key='total_mm'):return max(abs(r[key]-v[key]) for v in group)
        targets=clk if r in dat else dat
        x=worst(targets)
        y=worst(dat if r in dat else clk)
        q=cfg['byte']
        tol=q['dq_group_mil'] if r in dat else q['dqs_pair_mil']
        margin=min(.0254*q['dq_dqs_mil']-x,.0254*tol-y,limit-r['total_mm'])
        r.update(delta_ps=r['flight_ps']-ref,flight_UI=r['flight_ps']*cfg['rate_MTps']/1e6,group_skew_mm=y,cross_skew_mm=x,margin_mm=margin,DQLM_mm=limit,geometry=('PASS' if margin>=0 else 'FAIL'),pkg_timing='UNKNOWN',impedance='UNVERIFIED')
    return rows
def analyze(d,cfg):
    if cfg.get('units')!='mm' or d.get('unit')!='mm':raise ValueError('Length unit mismatch')
    if cfg['byte']['nets']!=signals:raise ValueError('Byte list changed')
    sk=cfg.get('stack')
    if not isinstance(sk,dict) or d['layers']!=sk['layers'] or any(not isinstance(v,(float,int)) or v<=0 for v in [sk.get('via_mm'),sk.get('via_ps_per_mm'),*(sk.get('ps_per_mm',{}).get(l) for l in ('F.Cu','B.Cu'))]):
        raise ValueError('Unknown stackup')
    if set(tuple(z) for z in d['zones'])!={(net,l,True) for net in ['GND','VDDQ'] for l in sk[net]}:raise ValueError('Missing zone or reference')
    rows=[];man=[]
    for n,i,j in zip(signals,ball1,ball2):
        a,b='U1.'+i,'U2.'+j
        rows.append(extract_path(d,n,a,b,sk))
        man.append(sum(abs(x-y) for x,y in zip(d['pads'][a][1:3],d['pads'][b][1:3])))
    return judge(rows,max(man),cfg)
def write(path,rows):
    with open(path,'w',newline='',encoding='utf8') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys());w.writeheader();w.writerows(rows)
