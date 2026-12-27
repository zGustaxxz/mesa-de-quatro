"""Gera garfada/mapa/*.json a partir de recortes do Overture Maps.

Uso: python3 gerar-mapa.py <pasta com place/segment/water/land_use .parquet> <pasta de saída> [cidade ...]
Lugares: Overture (Meta, Foursquare, Microsoft). Ruas, água e parques: OpenStreetMap via Overture.
"""
import sys, json, re, unicodedata, multiprocessing as mp
from collections import Counter
import duckdb, shapely, shapely.ops as ops
from shapely import wkb

CIDADES = {
 'porto-alegre':(-51.38,-30.24,-50.93,-29.62),'sao-paulo':(-46.80,-23.70,-46.50,-23.46),'rio-de-janeiro':(-43.47,-23.04,-43.09,-22.80),
 'curitiba':(-49.36,-25.53,-49.18,-25.35),'florianopolis':(-48.65,-27.72,-48.38,-27.40),'belo-horizonte':(-44.04,-20.02,-43.86,-19.80),
 'brasilia':(-48.10,-15.88,-47.79,-15.70),'salvador':(-38.54,-13.02,-38.32,-12.86),'recife':(-34.97,-8.17,-34.83,-7.97),
 'fortaleza':(-38.60,-3.83,-38.42,-3.69),'serra-gaucha':(-51.25,-29.42,-50.80,-29.12)}

# ordem = índice gravado no arquivo; app.js usa a mesma lista
TIPOS = [('pizza','pizza'),('burger','burger|hot_dog'),('japones','sushi|japanese|ramen|poke|hawaiian'),('massa','italian|pasta'),
 ('carne','steak|barbecue|argentin|uruguay|grill'),('mar','seafood|fish_'),('doce','ice_cream|dessert|gelato|cupcake|frozen_yog|candy|chocol|donut|pie_shop|acai|pancake'),
 ('padaria','baker|bagel|patisserie'),('cafe','cafe|coffee|tea_room|breakfast'),('sanduiche','sandwich|deli|fast_food|food_truck'),
 ('verde','vege|vegan|salad|health|gluten'),('asiatico','chinese|asian|thai|korean|indian|vietnam'),('arabe','arab|leban|eastern|kebab|turk|greek'),
 ('mexicano','mexic|texmex|taco'),('frango','chicken'),('suco','juice|bubble'),('bar','bar|pub|beer|brew|lounge|wine|speakeasy|distill')]
def tipo(p):
    for i,(_,r) in enumerate(TIPOS):
        if re.search(r,p or ''): return i
    return len(TIPOS)  # prato feito

def norm(s): return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())

def pal(s): return re.findall(r'[a-z0-9]+',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())

def linha(coords):
    """polyline do Google, precisão 5: texto curto que o navegador decodifica rápido"""
    out=[]; py=px=0
    for x,y in coords:
        y=round(y*1e5); x=round(x*1e5)
        for v in (y-py,x-px):
            v=~(v<<1) if v<0 else v<<1
            while v>=32: out.append(chr((32|(v&31))+63)); v>>=5
            out.append(chr(v+63))
        py,px=y,x
    return ''.join(out)

NIVEL={'motorway':0,'trunk':0,'primary':1,'secondary':2,'tertiary':3,'residential':4,'living_street':4,'unclassified':4,'pedestrian':4}

def cidade(a):
    src,dst,k,(w,s,e,n)=a
    c=duckdb.connect(); c.execute('set threads=1')
    dentro=f"bbox.xmax>={w} and bbox.xmin<={e} and bbox.ymax>={s} and bbox.ymin<={n}"
    cx=shapely.box(w,s,e,n)
    # lugares, do mais confiável para o menos; a ordem do arquivo desempata a busca
    brutos=[]
    for g,nome,end,loc,p in c.sql(f"""select geometry,names.primary,addresses[1].freeform,addresses[1].locality,taxonomy.primary
        from '{src}/place.parquet' where {dentro} and names.primary is not null and coalesce(operating_status,'open')<>'permanently_closed' and taxonomy.primary<>'internet_cafe'
        and ((taxonomy.hierarchy[1]='food_and_drink' and confidence>=.45) or (confidence>=.6 and basic_category in ('food_service','food_and_beverage_store','event_or_party_service','convenience_store','hotel','lodging')
          and regexp_matches(lower(names.primary),'\\b(restaurante|pizzaria|lancheria|churrascaria|galeteria|hamburgueria|xis)\\b') and not regexp_matches(lower(names.primary),'equipamento|empresaria|para restaurante')))
        order by confidence desc""").fetchall():
        pt=wkb.loads(bytes(g)); x,y=round(pt.x,5),round(pt.y,5); nome=re.sub(r'\s+',' ',nome).strip()[:70]
        if len(norm(nome))>1 and w<=x<=e and s<=y<=n: brutos.append([nome,x,y,p,re.sub(r'\s+',' ',end or '').strip(' ,-')[:80],re.sub(r'[ ,-]+(rs|sp|rj|pr|sc|mg|df|ba|pe|ce)$','',(loc or '').strip(),flags=re.I)])
    # cidade: grafia mais comum; quem veio sem cidade (ou com bairro) herda a dos vizinhos
    graf={}
    for b in brutos: graf.setdefault(norm(b[5]),Counter())[b[5]]+=1
    boa={k:v.most_common(1)[0][0] for k,v in graf.items() if k and k!='brasil' and sum(v.values())>=max(12,len(brutos)//2000)}
    grade={}
    for b in brutos:
        b[5]=boa.get(norm(b[5]),'')
        if b[5]: grade.setdefault((int(b[1]*50),int(b[2]*50)),[]).append(b)
    for b in brutos:
        if b[5]: continue
        gx,gy=int(b[1]*50),int(b[2]*50); viz=[v for i in(-1,0,1) for j in(-1,0,1) for v in grade.get((gx+i,gy+j),())]
        viz.sort(key=lambda v:(v[1]-b[1])**2+(v[2]-b[2])**2)
        if viz: b[5]=Counter(v[5] for v in viz[:9]).most_common(1)[0][0]
    # duplicados: mesmo nome até 80 m, ou mesmo miolo do nome até 60 m ("Quiero Café" e "Quiero Café Canoas")
    comuns=set('restaurante bar pizzaria lancheria lanches cafe cafeteria churrascaria padaria confeitaria hamburgueria sorveteria e de do da dos das o a the grill pub delivery ltda me loja unidade shopping'.split())
    cid={t for v in boa.values() for t in pal(v)}
    L=[]; perto={}
    for nome,x,y,p,end,loc in brutos:
        m=norm(nome); nu={t for t in pal(nome) if t not in comuns and t not in cid}; gx,gy=int(x*1000),int(y*1000); igual=False
        for i in(-1,0,1):
            for j in(-1,0,1):
                for a,b_,m2,nu2 in perto.get((gx+i,gy+j),()):
                    dx,dy=abs(a-x),abs(b_-y)
                    if (m==m2 and dx<.0008 and dy<.0008) or (dx<.0006 and dy<.0006 and nu and nu2 and (nu<=nu2 or nu2<=nu) and max(map(len,nu&nu2))>3): igual=True
        if igual: continue
        perto.setdefault((gx,gy),[]).append((x,y,m,nu))
        L.append([nome,round(y*1e5),round(x*1e5),tipo(p),end+((', ' if end else '')+loc if loc and pal(end)[-len(pal(loc)):]!=pal(loc) else '')])
    # ruas
    G={}
    for g,nome,cl in c.sql(f"select geometry,names.primary,class from '{src}/segment.parquet' where {dentro} and subtype='road'").fetchall():
        if cl in NIVEL: G.setdefault((NIVEL[cl],nome or ''),[]).append(wkb.loads(bytes(g)))
    nomes=['']; ix={'':0}; ruas=[[] for _ in range(5)]
    for (nv,nome),gs in G.items():
        u=ops.linemerge(gs) if len(gs)>1 else gs[0]
        u=shapely.intersection(shapely.simplify(u,.00003 if nv>2 else .00002),cx)
        if nome not in ix: ix[nome]=len(nomes); nomes.append(nome)
        for l in getattr(u,'geoms',[u]):
            if l.geom_type=='LineString' and len(l.coords)>1: ruas[nv].append([ix[nome],linha(l.coords)])
    # áreas
    def areas(f,cond,tol,minimo):
        ps=[wkb.loads(bytes(r[0])) for r in c.sql(f"select geometry from '{src}/{f}.parquet' where {dentro} and {cond}").fetchall()]
        ps=[shapely.make_valid(p) for p in ps if p.geom_type in('Polygon','MultiPolygon')]
        u=shapely.simplify(shapely.unary_union([shapely.intersection(p,cx) for p in ps]),tol); out=[]
        for p in getattr(u,'geoms',[u]):
            if p.geom_type=='Polygon' and p.area>minimo: out.append([linha(p.exterior.coords)]+[linha(r.coords) for r in p.interiors if shapely.Polygon(r).area>minimo/4])
        return out
    D={'caixa':[w,s,e,n],'nomes':nomes,'ruas':ruas,'agua':areas('water','true',.00005,1e-7),'verde':areas('land_use',"subtype in('park','horticulture','golf')",.00005,3e-7)}
    for suf,o in(('lugares',L),('ruas',D)):
        with open(f'{dst}/{k}-{suf}.json','w') as f:
            if suf=='lugares': f.write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in o)+'\n]\n')
            else: json.dump(o,f,ensure_ascii=False,separators=(',',':'))
    return k,len(L),sum(map(len,ruas)),len(D['agua']),len(D['verde'])

if __name__=='__main__':
    src,dst=sys.argv[1:3]
    with mp.Pool(4) as p:
        for r in p.imap_unordered(cidade,[(src,dst,k,v) for k,v in CIDADES.items() if not sys.argv[3:] or k in sys.argv[3:]]): print(*r,flush=True)
