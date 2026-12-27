#!/usr/bin/env python3
"""Кожен ключ з експорту Google Ads -> сторінка. Пише dist/karta-klyuchiv.csv"""
import csv,re,sys
from build import P,path,plain
RULES=[(r'киев|київ|киеве|троещина','kyiv'),(r'затир\w+ (для|плитки (на|тепл))|затирка для|шпаклевк','b_grout'),(r'затир|фугов|расшивк|шв[оыа]|шов|заделк','grout'),(r'мозаичн|клинкерной плитки$|разновидн|^кафельной плитки$|плитка строит|плитка керамогранит цена|плитка из керамо|цена (керамогранитной|плитки керам)|^плитка для$|^на плитку$|крупная плитка|красивые','b_types'),(r'мозаик|бассейн','mosaic'),(r'клинкер|улице|балкон|лоджи|тротуар','outdoor'),(r'ступен|сход','stairs'),
(r'елочк|диагон|раскладк|углом|из разной|30 на 30','pattern'),(r'рез[ка]*\b|резк|подрез|запил|распил|раскрой|окантовк|сверлен','cut'),(r'(плитки|линолеума|стяжка) на плитку','b_over'),(r'стяжк|выравнив|гидроизол|грунтов|теплого пола|тёплого|пол под плитку|под штукатурку','prep'),(r'этап|технолог','b_steps'),
(r'крупн|широкоформ|керамогранит','large'),(r'(кухн|фартук)','kitchen'),(r'ванн|санузл','bath'),(r'фото','projects'),(r'стен|стін|настенн|откос|облицов','wall'),
(r'(укла|лож|работ|расцен).*(пол|напольн)|(пол|напольн).*(уклад|работ)','floor'),(r'цен.*(уклад|работ|плиточник)|(уклад|полож|работ|плиточник).*цен|(стоимост|расценк|прайс).*','price'),(r'^(плитк|цена|керамик|пол|кафель|ламинат).*(пол|напольн|офис|дом|комнат|45х45|ламинат|плитк|кафел)|полы|плитки на пол|дешев','b_choose'),(r'цен|расцен|стоимост|прайс|сколько','price'),(r'ремонт','grout')]
def pick(k):
    for r,p in RULES:
        if re.search(r,k): return p
    return 'services'
if __name__=='__main__':
    rows=[r for r in csv.reader(open(sys.argv[1],encoding='utf-16',newline=''),delimiter='\t')][3:]; out=[];agg={}
    txt={p:(' '.join([v['T'],v['D'],v['H'],v['L'],plain(' '.join(v['body']))]+[a+' '+b for a,b in v['faq']])).lower().replace('ё','е') for p,v in P['ru'].items()}
    uk={p:(' '.join([v['T'],v['D'],v['H'],v['L'],plain(' '.join(v['body']))]+[a+' '+b for a,b in v['faq']])).lower() for p,v in P['uk'].items()}
    txt={p:v+' '+uk.get(p,'') for p,v in txt.items()}
    miss=[]
    for r in rows:
        if not r or not r[0].strip(): continue
        k=r[0].strip().lower();v=int(r[2] or 0);p=pick(k)
        st=[w[:max(3,len(w)-3)] if len(w)>5 else w[:max(2,len(w)-1)] for w in re.findall(r'[а-яёіїє]+|\d+',k.replace('ё','е')) if len(w)>2]
        if k!='одобрение сходов':
            m=[s for s in st if s not in txt[p]]
            if m: miss.append((k,p,m))
        out.append([r[0],v,p,path('uk',p),path('ru',p)]);a=agg.setdefault(p,[0,0]);a[0]+=1;a[1]+=v
    with open('dist/karta-klyuchiv.csv','w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(['Ключ','Пошуків на місяць','Сторінка','URL українською','URL російською']);w.writerows([[a,b,P['uk'][c]['N'],d,e] for a,b,c,d,e in sorted(out,key=lambda x:-x[1])])
    print(len(out),sorted(agg.items(),key=lambda x:-x[1][1])); print('MISS',len(miss)); [print(*x) for x in miss]
