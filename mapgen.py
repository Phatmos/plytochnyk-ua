"""Межі районів (дані OpenStreetMap, ODbL) -> map.json із SVG-контурами"""
import json,math,sys
from shapely.geometry import shape
from shapely.ops import unary_union,transform,linemerge
G=json.load(open(sys.argv[1]))['features']
RU={'Голосіївський район':('Голосеевский','Holosiivskyi'),'Дарницький район':('Дарницкий','Darnytskyi'),'Деснянський район':('Деснянский','Desnianskyi'),'Дніпровський район':('Днепровский','Dniprovskyi'),'Оболонський район':('Оболонский','Obolonskyi'),'Печерський район':('Печерский','Pecherskyi'),'Подільський район':('Подольский','Podilskyi'),'Святошинський район':('Святошинский','Sviatoshynskyi'),"Солом'янський район":('Соломенский','Solomianskyi'),'Солом’янський район':('Соломенский','Solomianskyi'),'Шевченківський район':('Шевченковский','Shevchenkivskyi'),'Новокодацький район':('Новокодакский','Novokodatskyi'),'Амур-Нижньодніпровський район':('Амур-Нижнеднепровский','Amur-Nyzhnodniprovskyi'),'Самарський район':('Самарский','Samarskyi'),'Соборний район':('Соборный','Sobornyi'),'Чечелівський район':('Чечеловский','Chechelivskyi'),'Індустріальний район':('Индустриальный','Industrialnyi'),'Центральний район':('Центральный','Tsentralnyi')}
LEFT={'Дарницький район','Деснянський район','Дніпровський район','Амур-Нижньодніпровський район','Самарський район','Індустріальний район'}
out={}
for c,sel in(('kyiv',lambda p:p['id'].startswith('UA80') and p['name']in RU),('dnipro',lambda p:p.get('city')=='Дніпро')):
    F=[(x['properties']['name'],shape(x['geometry']).buffer(0)) for x in G if sel(x['properties'])]
    u=unary_union([g for _,g in F]);x0,y0,x1,y1=u.bounds
    my=lambda y:math.degrees(math.log(math.tan(math.pi/4+math.radians(y)/2)))
    W=640;H=560;k=min((W-24)/(x1-x0),(H-24)/(my(y1)-my(y0)));ox=(W-k*(x1-x0))/2;oy=(H-k*(my(y1)-my(y0)))/2
    pr=lambda x,y,z=None:(ox+(x-x0)*k,oy+(my(y1)-my(y))*k)
    P=[(n,transform(lambda xs,ys,zs=None:tuple(zip(*[pr(a,b) for a,b in zip(xs,ys)])) if hasattr(xs,'__iter__') else pr(xs,ys),g)) for n,g in F]
    def d(g):
        gs=list(g.geoms) if g.geom_type.startswith('Multi') or g.geom_type=='GeometryCollection' else [g];o=''
        for q in gs:
            if q.geom_type=='Polygon' and q.area>30: o+='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in q.exterior.coords[:-1])+'Z'
            if q.geom_type=='LineString' and q.length>4: o+='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in q.coords)
        return o
    L=unary_union([g.buffer(1.5) for n,g in P if n in LEFT]);R=unary_union([g for n,g in P if n not in LEFT])
    riv=L.boundary.intersection(R.buffer(.1)); riv=linemerge(riv) if riv.geom_type=='MultiLineString' else riv
    out[c]=dict(areas=[dict(ru=RU[n][0],en=RU[n][1],d=d(g.simplify(1.6)),x=round(g.representative_point().x),y=round(g.representative_point().y)) for n,g in P],river=d(riv.simplify(1.5)),b=[x0,my(y0),x1,my(y1)],k=k,ox=ox,oy=oy)
    print(c,len(F),len(out[c]['river']))
json.dump(out,open('map.json','w'),ensure_ascii=False)
