#!/usr/bin/env python3
"""python3 build.py           -> dist/site    живий сайт (чисті URL)
   python3 build.py --github  -> dist/github  версія для GitHub Pages, заявки йдуть повідомленням у Telegram
   python3 build.py --preview -> dist/preview плоскі файли для перегляду"""
import re,json,sys,shutil,html,datetime
from pathlib import Path
from ui import *
from ui3 import TIPS,W,CW
from content.projects import PR
from content.photos import C as PHC,GAL,SHOTS,ALL
NOLOC={'pool','cant','black','calac','roof','dark','fire','grate'} # місце не вказане: у schema не пишемо адресу
PRE='--preview' in sys.argv; GH='--github' in sys.argv; ROOT=Path(__file__).parent; OUT=ROOT/'dist'/('preview' if PRE else 'github' if GH else 'site')
CFG=json.loads((ROOT/'config.json').read_text()); R=json.loads((ROOT/'rates.json').read_text())
DOM=(CFG['github_pages'] if GH else CFG['domain']).rstrip('/'); BASE='/'+DOM.split('/',3)[3] if GH else ''; L=['uk','ru','en']; NI={'uk':0,'ru':1,'en':2}; DATE='2026-12-31'; esc=lambda s:html.escape(str(s),quote=True)
SVC=['bath','floor','wall','kitchen','large','stairs','mosaic','grout','cut','prep','pattern','outdoor','hidden']; POSTS=['b_price','b_slab','b_heat','b_shower','b_mitre','b_glue','b_spare','b_grout','b_over','b_steps','b_choose','b_types']
PIC=dict(kyiv='bath-marble',dnipro='floor-wood',services='stairs-pechersk',price='bath-gold',bath='bath-marble',floor='floor-wood',wall='bath-gold',kitchen='kitchen-after',large='kitchen-after',stairs='stairs-pechersk',mosaic='bath-terrazzo',grout='joint',cut='mitre-corner',prep='waterproof',pattern='floor-wood',outdoor='stairs-koncha',about='stairs-marble',b_steps='floor-wood',b_choose='bath-terrazzo',b_over='waterproof',b_grout='joint',b_types='bath-gold')
REL=dict(hidden=['bath','kitchen','cut','mosaic'],kyiv=['bath','large','stairs','price'],dnipro=['bath','floor','outdoor','price'],services=['price','kyiv','dnipro','b_steps'],price=['b_price','floor','large','cut'],bath=['hidden','grout','b_shower','prep'],floor=['b_heat','pattern','b_choose','large'],wall=['bath','kitchen','cut','large'],kitchen=['wall','mosaic','large','b_grout'],large=['floor','stairs','cut','kitchen'],stairs=['cut','large','outdoor','projects'],mosaic=['grout','bath','kitchen','b_types'],grout=['b_grout','bath','floor','mosaic'],cut=['stairs','large','wall','price'],prep=['floor','bath','outdoor','b_steps'],pattern=['floor','b_steps','calc','large'],outdoor=['stairs','prep','b_types','large'],about=['projects','kyiv','dnipro','contact'],b_steps=['prep','pattern','grout','b_over'],b_choose=['floor','kitchen','large','b_types'],b_over=['prep','floor','wall','b_steps'],b_grout=['grout','bath','kitchen','mosaic'],b_types=['large','mosaic','outdoor','b_choose'],calc=['price','cut','pattern','b_choose'],projects=['bath','kitchen','stairs','about'],contact=['about','kyiv','dnipro','price'],blog=['services','price','calc','projects'])
from tr_uk import UKD
MISS=set()
fmt0=lambda n:f'{round(n):,}'.replace(',','\u00a0')
def _ex(a,f,cut,hole): w=a*R['m2']*R['format'][f];return(w,cut*R['cut']+hole*R['hole'],a*R['mat'])
EX=dict(bath=_ex(26.8,'f120',3,8),floor=_ex(20,'f120',0,0),stairs=_ex(5.6,'slab',12,0))
TOK=dict(m2=str(R['m2']),cut=str(R['cut']),hole=str(R['hole']),rev=str(R['rev']),mat=str(R['mat']),ea='26,8',ew=fmt0(EX['bath'][0]),ex=fmt0(EX['bath'][1]),em=fmt0(EX['bath'][2]),et=fmt0(sum(EX['bath'])),fw=fmt0(EX['floor'][0]),fm=fmt0(EX['floor'][2]),ft=fmt0(sum(EX['floor'])),st=fmt0(sum(EX['stairs'])),house70=fmt0(70*R['m2']*R['format']['f120']))
P={}
for l in L:
    P[l]={}
    for blk in re.split(r'^=== ',(ROOT/f'content/{l}.txt').read_text(),flags=re.M)[1:]:
        head,rest=blk.split('\n',1); k,slug=[x.strip() for x in head.split('|')]
        for a,b in TOK.items(): rest=rest.replace('{%s}'%a,b)
        p=dict(slug=slug,k=k,body=[],faq=[])
        for ln in rest.strip().split('\n'):
            if re.match(r'[NTDHL]: ',ln): p[ln[0]]=ln[3:].strip()
            elif ln.startswith('? '): p['faq'].append([ln[2:],''])
            elif ln.startswith('! '): p['faq'][-1][1]=ln[2:]
            else: p['body'].append(ln)
        P[l][k]=p
for l in L:
    n=NI[l]
    for x in PR:
        q=x[5+n]; pre='proekty' if n<2 else 'projects'; tail=[' — фото проєкту',' — фото проекта',' — project photos'][n]
        d=q[2]+' '+q[4]; d=d if len(d)<=158 else d[:155].rsplit(' ',1)[0]+'…'
        nl=x[0] in NOLOC; ti=(q[0] if nl else f'{q[0]}, {q[1]}')+tail; ti=ti if len(ti)<=62 else ti[:-len(tail)]
        P[l]['p_'+x[0]]=dict(slug=f'{pre}/{x[4]}',k='p_'+x[0],body=[],faq=[],N=q[0],T=ti,D=d,H=q[0] if nl else f'{q[0]}: {q[1]}',L=q[2],loc=q[1],was=q[3],did=q[4],fx=q[5])
def path(l,k): s=P[l][k]['slug']; return '/'+('' if l=='uk' else l+'/')+(s+'/' if s else '')
def url(l,k):
    if k not in P[l]: l='uk'
    return f"{l}-{k.replace('_','-')}.html" if PRE else BASE+path(l,k)
A='' if PRE else BASE+'/'
import hashlib; VER=hashlib.md5((ROOT/'static/site.css').read_bytes()+(ROOT/'static/site.js').read_bytes()).hexdigest()[:8] # щоб браузер не тримав старі стилі
EVE=dict(pool='o-pool',lounge='o-pool-lounge',step='o-step-tape2',shower='o-shower-dark',gold='bath-gold',kitchen='kitchen-after',corner='o-black-corner',grate='o-grate-fit',black='o-black',marble='bath-marble',outstep='o-outstep') # вечірні версії кадрів g-*
def img(n,i,sizes='(max-width:820px) 100vw, 50vw',eager=False,alt=None):
    import cv2
    h,w=DIM.setdefault(n,cv2.imread(str(ROOT/f'assets/img/{n}.webp')).shape[:2])
    if n[:2]=='g-' and alt is None: alt=re.search(r'alt="([^"]*)"',img(EVE[n[2:]],i))[1] # підпис беремо від денного кадру
    if n[:2]=='l-': return f'<video class="lvv" muted loop playsinline preload="none" poster="{A}assets/img/{n}.webp" data-live="{A}assets/live/{n[2:]}.mp4" width="{w}" height="{h}" role="img" aria-label="{esc(T(L[i]).x(*PHC[n]))}"></video>'
    return f'<img src="{A}assets/img/{n}.webp" srcset="{A}assets/img/{n}-400.webp 480w, {f'{A}assets/img/{n}-860.webp 860w, ' if w>860 and not PRE else ''}{A}assets/img/{n}.webp {w}w" sizes="{sizes}" width="{w}" height="{h}" alt="{esc(((T('uk') if i==0 else T('ru') if i==1 else T('en')).x(*A2[n]) if n in A2 else IMG[n][i]) if alt is None else alt)}"'+(' fetchpriority="high">' if eager else ' loading="lazy" decoding="async">')
DIM={}
LOGO='<svg viewBox="0 0 36 36" aria-hidden="true"><path fill="currentColor" d="M0 0h17v17H0zM0 19h17v17H0zM19 19h17v17H19z"/><path fill="#e3b768" d="M19 0h8l9 9v8H19z"/></svg>'
def inline(s,l):
    s=esc(s).replace('&#x27;',"'").replace('&quot;','"')
    s=re.sub(r'\[\[(\w+)\|(.+?)\]\]',lambda m:f'<a href="{url(l,m[1])}">{m[2]}</a>',s)
    return re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',s)
def plain(s): return re.sub(r'\*\*','',re.sub(r'\[\[\w+\|(.+?)\]\]',r'\1',s))
class T:
    def __init__(s,l): s.l=l; s.i=NI[l]
    def x(s,*a):
        if len(a)==3: return a[s.i]
        if s.l=='uk' and a[0] not in UKD: MISS.add(a[0])
        return a[1] if s.l=='en' else a[0] if s.l=='ru' else UKD.get(a[0],a[0])
    def __call__(s,k): return U[k][s.i]
def opt(t,pre,keys): return ''.join(f'<option value="{k}">{t(pre+k)}</option>' for k in keys)
IC=dict(doc='<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',shield='<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4"/>',pin='<path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2.4"/>',tile='<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',phone='<path d="M6 4h3l2 5-2 1a11 11 0 005 5l1-2 5 2v3a2 2 0 01-2 2A15 15 0 014 6a2 2 0 012-2z"/>',cam='<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',mail='<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>',
bath='<path d="M3 12h18v3a4 4 0 01-4 4H7a4 4 0 01-4-4zM6 12V6a2.500 2.500 0 015 0M7 19l-1 2M17 19l1 2"/>',floor='<path d="M3 17l9-5 9 5-9 5zM7.500 14.500l9 5M16.500 14.500l-9 5M12 3v6M9.500 6.500L12 9l2.500-2.500"/>',wall='<path d="M3 4h18v16H3zM3 9.300h18M3 14.700h18M9 4v5.300M15 9.300v5.400M9 14.700V20"/>',kitchen='<path d="M3 11h18v9H3zM12 11v9M6 14v2M15 14v2M6 7h3M15 7h3M4.500 4h15"/>',large='<path d="M6 2.500h12v19H6zM9 18c1-5 5-4 6-11M3 6v12M21 6v12"/>',stairs='<path d="M3 20h18V5h-4.500v4.500H12V14H7.500v3H3z"/>',mosaic='<path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z"/>',grout='<path d="M3 5h8v14H3zM13 5h8v14h-8zM12 2v20"/>',cut='<path d="M4 20L20 4M4 20h9l7-7V4M9 15h3"/>',prep='<path d="M3 20h18M3 16c3-2 6 2 9 0s6-2 9 0M12 3l4 5h-8zM12 8v4"/>',pattern='<path d="M3 9l6-6 3 3-6 6zM12 6l6 6-3 3-6-6zM6 15l6-6M15 15l-6 6-3-3 6-6zM18 12l3 3-6 6"/>',outdoor='<path d="M12 2v3M4.500 5.500L6.500 7.500M19.500 5.500l-2 2M7 12a5 5 0 0110 0M2 16h20M5 20h14"/>',house='<path d="M3 11l9-8 9 8v10H3zM9 21v-7h6v7"/>',
hidden='<path d="M4 4h16v16H4zM9 9h6v6H9z"/>',
play='<path d="M8 5l11 7-11 7z" fill="currentColor"/>',user='<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.600-7 8-7s8 2 8 7"/>',bk='<path d="M19 12H5M11 6l-6 6 6 6"/>',dn='<path d="M6 9l6 6 6-6"/>',up='<path d="M6 15l6-6 6 6"/>',snd='<path d="M4 9v6h4l5 4V5L8 9zM16.500 8.500a5 5 0 010 7M19 6a9 9 0 010 12"/>',mute='<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>',two='<path d="M2 13l4 4L14 7M10 16l1 1L20 7"/>',sig='<path d="M4 20v-4M9 20v-7M14 20V9M19 20V5"/>',wifi='<path d="M3 9c5-5 13-5 18 0M6 13c3-3 9-3 12 0M9.500 16.500c1.500-1.500 3.500-1.500 5 0"/>',bat='<path d="M2 8h17v9H2zM21.500 11v3"/><path fill="currentColor" d="M4 10h12v5H4z"/>',clip='<path d="M20 11l-8 8a5 5 0 01-7-7l9-9a3.500 3.500 0 015 5l-9 9a1.800 1.800 0 01-2.500-2.500L15 7"/>',mic='<path d="M9 4h6v9H9zM5 11c0 9 14 9 14 0M12 18v3"/>',arr='<path d="M5 12h14M13 6l6 6-6 6"/>',x='<path d="M6 6l12 12M18 6L6 18"/>',ok='<path d="M4 12.500l5 5L20 6.500"/>',tg='<path d="M21 4L3 11l6 2.500L19 6l-7.500 8.500L18 20z"/>',calc='<path d="M5 3h14v18H5zM8 6.500h8v3H8zM8.500 13h.01M12 13h.01M15.500 13h.01M8.500 17h.01M12 17h.01M15.500 17h.01"/>',gift='<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-5 0-6-4-3-4 2 0 3 4 3 4s1-4 3-4c3 0 2 4-3 4z"/>',laser='<path d="M8 13h8v8H8zM12 13V9M3 6h18M12 3v6"/>',cup='<path d="M7 3v6M17 3v6M4 9h6v4H4zM14 9h6v4h-6zM7 13v8M17 13v8M7 17h10"/>',saw='<circle cx="12" cy="12" r="6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M18.400 5.600l-2 2M7.600 16.400l-2 2"/><circle cx="12" cy="12" r="1.500"/>',ig='<path d="M4 4h16v16H4z"/><circle cx="12" cy="12" r="3.800"/><path d="M16.500 7.500h.01"/>',fb='<path d="M14 8h3V4h-3c-2.500 0-4 1.500-4 4v3H7v4h3v6h4v-6h3l1-4h-4V9c0-.6.4-1 1-1z"/>',ask='<path d="M4 4h16v12H10l-5 4v-4H4zM9 9h6M9 12h4"/>')
def ic(n): return f'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">{IC[n]}</svg>'
SW='<svg class="sw" viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 12C80 3 210 2 297 8"/></svg>'
TEL='tel:'+CFG['phone'].replace(' ','')
WZ='data-wiz'
def lk(l,k): return url(l,k if k in P[l] else 'calc')
def cta(t,k,x='c1',lab='cta'): return f'<a class="btn" {WZ} href="{url(t.l,"calc")}">{t(lab)} {ic("arr")}</a>'
def rq(t,cls='btn ln',lab='m2'): return f'<button type="button" class="{cls}" data-pop="form">{t(lab)}</button>'
def wiz(t): return f'<div class="wiz"><noscript>{price(t)}</noscript></div>'
def pair(t,a,b,la,lb):
    return f'<div class="ba">{img(a,t.i,"(max-width:900px) 100vw, 620px")}{img(b,t.i,"(max-width:900px) 100vw, 620px")}<i></i><span class="l">{la}</span><span class="r">{lb}</span><input type="range" min="0" max="100" value="50" aria-label="{t("balab")}"></div>'
PAIRS=[('kitchen-before','kitchen-after','p_kitchen','before','after'),('waterproof','bath-gold','p_gold','st_a','st_b')]
U['inwork']=['У роботі','В работе','In progress'];U['eymk']=['Ціни на ринку','Цены на рынке','Market rates'];U['eytl']=['Інструмент','Инструмент','Tools'];U['abl']=['Хто ми','Кто мы','About us'];U['st_a']=["Гідроізоляція","Гидроизоляция","Waterproofing"];U['st_b']=["Плитка","Плитка","Tile"]
def slider(t):
    i=t.i;l=t.l
    pan=''.join(f'<div data-p="ba" data-i="{n}"{" hidden" if n else ""}>{pair(t,a,b,t(x),t(y))}</div>' for n,(a,b,_,x,y) in enumerate(PAIRS))
    tx=''.join(f'<div data-p="ba" data-i="{n}"{" hidden" if n else ""}><p class="ey">{P[l][k]["loc"]}</p><h3>{P[l][k]["N"]}</h3><p>{P[l][k]["did"]}</p><a class="btn nv" href="{url(l,k)}">{t("bfull")} {ic("arr")}</a></div>' for n,(_,_,k,_,_) in enumerate(PAIRS))
    th=''.join(f'<button type="button" data-b="ba" value="{n}" aria-pressed="{str(n==0).lower()}">{img(b,i,"240px",alt="")}{P[l][k]["N"]}</button>' for n,(_,b,k,_,_) in enumerate(PAIRS))
    more=[p for p in PR if p[0] not in('kitchen','gold')][:4]
    th+=''.join(f'<a href="{url(l,"p_"+p[0])}">{img(p[1][0],i,"240px",alt="")}{P[l]["p_"+p[0]]["N"]}</a>' for p in more)
    return f'<div class="bas"><div>{pan}</div><div class="bat"><div class="btx">{tx}</div><div class="thumbs">{th}</div></div></div>'
def pat(kind,g='#fff',a='#ced1d5',b='#bbbfc3'):
    o=''
    if kind=='straight': o=''.join(f'<path fill="{a if (x+y)%2 else b}" d="M{x*60+2} {y*60+2}h56v56h-56z"/>' for x in range(4) for y in range(4))
    if kind=='offset': o=''.join(f'<path fill="{a if (x+y)%2 else b}" d="M{x*120+2-(y%3)*40} {y*40+2}h116v36h-116z"/>' for x in range(4) for y in range(6))
    if kind=='diagonal': o='<g transform="rotate(45 120 120)">'+''.join(f'<path fill="{a if (x+y)%2 else b}" d="M{x*60+2-90} {y*60+2-90}h56v56h-56z"/>' for x in range(7) for y in range(7))+'</g>'
    if kind=='herringbone':
        for i in range(-10,14):
            for j in range(-5,8):
                x=i*30+j*60; y=i*30-j*60
                if -60<x<240 and -90<y<240: o+=f'<path fill="{a}" d="M{x+1.5} {y+1.5}h57v27h-57z"/><path fill="{b}" d="M{x+1.5} {y+31.5}h27v57h-27z"/>'
    if kind=='mosaic':
        import random; r=random.Random(7); c=['#667d98','#2c343e','#99acc1','#e1e7ed','#fff','#c26e3d']; w=[8,6,5,3,2,.4]
        o=''.join(f'<path fill="{r.choices(c,w)[0]}" d="M{x*24+1} {y*24+1}h22v22h-22z"/>' for x in range(10) for y in range(10))
    return f'<svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="{g}" d="M0 0h240v240H0z"/>{o}</svg>'

ORD=['large','bath','floor','stairs','kitchen','hidden','wall','cut','outdoor','mosaic','pattern','grout','prep']
def pcard(t,p,c=''):
    k='p_'+p[0];q=P[t.l][k]
    return f'<a class="pj {c}" data-t="{p[3]}" href="{url(t.l,k)}">{img(p[1][0],t.i,"(max-width:820px) 100vw, 620px" if c else "(max-width:820px) 100vw, 400px")}<span class="chip">{q["loc"]}</span><div><b>{q["N"]}</b><ul>{"".join(f"<li>{x}</li>" for x in q["fx"])}</ul><span class="go">{t("open")} {ic("arr")}</span></div></a>'
def arrows(t): return f'<div class="arr"><button type="button" aria-label="{t("prev")}">‹</button><button type="button" aria-label="{t("next")}">›</button></div>'
fm=lambda n:f'{round(n):,}'.replace(',','&nbsp;')
def price(t):
    pc=lambda x:f'+{round((x-1)*100)}%'
    rows=[(t('p_base'),t('p_bases'),f"{t('from')} {fm(R['m2'])} {t('pern')}")]+[(t('fm_'+k),t('c_format'),f"{fm(R['m2']*R['format'][k])} {t('pern')}") for k in('f120','slab','mosaic')]+[(t('pt_'+k),t('c_pattern'),pc(R['pattern'][k])) for k in('diagonal','herringbone')]
    rows+=[(t('p_cut'),'',f"{fm(R['cut'])} {t('lm')}"),(t('p_hole'),'',f"{fm(R['hole'])} {t('pc')}"),(t('p_rev'),'',f"{fm(R['rev'])} {t('lm')}"),(t('o_mat'),t('p_mats'),f"{fm(R['mat'])} {t('pern')}"),(t('c_grout')+': '+t('g_epoxy').lower(),'',f"+{fm(R['epoxy'])} {t('pern')}"),(t('p_prep'),'',t('p_ask'))]
    return f'<table class="price"><caption class="skip">{t("p_cap")}</caption><tbody>'+''.join(f'<tr><th scope="row">{a}'+(f'<small>{b}</small>' if b else '')+f'</th><td>{c}</td></tr>' for a,b,c in rows)+'</tbody></table>'
def lines(ls,t):
    out=[];ul=False;h3=False
    for ln in ls:
        li=ln.startswith('- ')
        if ul and not li: out.append('</ul>');ul=False
        if not ln.strip(): continue
        if li:
            if not ul: out.append('<ul class="tick">');ul=True
            out.append(f'<li>{inline(ln[2:],t.l)}</li>')
        elif ln.startswith('### '):
            if h3: out.append('</div>')
            out.append(f'<div class="sub3"><h3>{inline(ln[4:],t.l)}</h3>');h3=True
        elif ln[0]!='@': out.append(f'<p>{inline(ln,t.l)}</p>')
    if ul: out.append('</ul>')
    if h3: out.append('</div>')
    return '\n'.join(out)
def crumbs(k,l):
    c=['home']
    if k in SVC: c.append('services')
    if k in POSTS: c.append('blog')
    if k[:2]=='p_': c.append('projects')
    if k[:2]=='c_' or k in('kyiv','dnipro'): c.append('where')
    return c+[k]
from pages import *
from pages import A2,CAT
import pages; pages.bind(globals()); A2.update(PHC)
def schema(k,t):
    l=t.l;p=P[l][k];u=DOM+path(l,k);org=DOM+'/#business'
    g=[{"@type":"HomeAndConstructionBusiness","@id":org,"name":t('brand'),"url":DOM+'/',"telephone":CFG['phone'].replace(' ',''),"email":CFG['email'],"image":DOM+'/assets/img/og.jpg',"logo":DOM+'/assets/icon-512.png',"priceRange":"₴₴","currenciesAccepted":"UAH","areaServed":[{"@type":"City","name":z} for z in [t('kyiv'),t('dnipro')]+KYIV[t.i][-7:]],"address":{"@type":"PostalAddress","addressLocality":t('kyiv'),"addressCountry":"UA"},"sameAs":[CFG['instagram'],CFG['facebook']]},
     {"@type":"WebSite","@id":DOM+'/#website',"url":DOM+'/',"name":t('brand'),"inLanguage":L,"publisher":{"@id":org}},
     {"@type":{"about":"AboutPage","contact":"ContactPage","projects":"CollectionPage","blog":"CollectionPage"}.get(k,"WebPage"),"@id":u+'#page',"url":u,"name":p['T'],"description":p['D'],"inLanguage":l,"isPartOf":{"@id":DOM+'/#website'},"dateModified":DATE}]
    if k!='home': g.append({"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":n+1,"name":P[l][c]['N'],"item":DOM+path(l,c)} for n,c in enumerate(crumbs(k,l))]})
    if k in SVC+['services','kyiv','dnipro','price','where'] or k[:2]=='c_':
        s={"@type":"Service","name":p['H'],"serviceType":P[l].get('services',P[l]['price'])['N'],"description":p['D'],"url":u,"provider":{"@id":org},"areaServed":[{"@type":"City","name":t(c)} for c in(['kyiv','dnipro'] if k not in('kyiv','dnipro') else [k])]}
        if k[:2]=='c_': s["areaServed"]=[{"@type":"Place","name":z.strip()} for z in p['N'].replace('Плиточник','').split(',')]
        if k in('bath','floor','wall','services','kyiv','dnipro','price','where') or k[:2]=='c_': s["offers"]={"@type":"Offer","priceCurrency":"UAH","priceSpecification":{"@type":"UnitPriceSpecification","minPrice":R['m2'],"priceCurrency":"UAH","unitCode":"MTK"}}
        g.append(s)
    if k in POSTS: g.append({"@type":"BlogPosting","headline":p['H'],"description":p['D'],"image":f"{DOM}/assets/img/{CAT[k]}.webp","datePublished":DATE,"dateModified":DATE,"author":{"@id":org},"publisher":{"@id":org},"mainEntityOfPage":{"@id":u+'#page'},"inLanguage":l})
    if k=='calc': g.append({"@type":"WebApplication","name":p['H'],"url":u,"applicationCategory":"UtilitiesApplication","operatingSystem":"Any","offers":{"@type":"Offer","price":0,"priceCurrency":"UAH"}})
    if k[:2]=='p_': g.append({"@type":"CreativeWork","name":p['H'],"description":p['D'],"image":[f"{DOM}/assets/img/{x}.webp" for x in next(q for q in PR if 'p_'+q[0]==k)[1]],"creator":{"@id":org}}|({} if k[2:] in NOLOC else {"locationCreated":{"@type":"Place","name":p['loc']}}))
    if k=='projects': g.append({"@type":"ImageGallery","image":[{"@type":"ImageObject","contentUrl":f"{DOM}/assets/img/{x[0]}.webp","caption":f"{x[2][t.i]}, {x[3][t.i]}"} for x in PROJ]})
    if p['faq']: g.append({"@type":"FAQPage","mainEntity":[{"@type":"Question","name":plain(a),"acceptedAnswer":{"@type":"Answer","text":plain(b)}} for a,b in p['faq']]})
    return json.dumps({"@context":"https://schema.org","@graph":g},ensure_ascii=False).replace('<','\\u003c')
OG=set()
def OGP(k):
    n=next(q for q in PR if 'p_'+q[0]==k)[1][0] if k[:2]=='p_' else CAT.get(k,'stairs-koncha'); OG.add(n); return n
def alts(k): return [l for l in L if k in P[l]]
def page(k,l,m=None,nf=False):
    t=T(l);p=P[l][k];title=t('h404') if nf else p['T'];u=DOM+path(l,k)
    seo=f'<meta name="robots" content="{"noindex" if nf or PRE or GH else "index,follow,max-image-preview:large"}">'
    if not nf: seo+=f'<link rel="canonical" href="{u}">'+''.join(f'<link rel="alternate" hreflang="{x}" href="{DOM+path(x,k)}">' for x in alts(k))+f'<link rel="alternate" hreflang="x-default" href="{DOM+path("uk",k)}">'
    ogi=DOM+('/assets/og/'+OGP(k)+'.jpg' if not PRE else '/assets/img/og.jpg'); loc=['uk_UA','ru_UA','en_GB'][t.i]
    C=dict(rates=R,phone=CFG['phone'],telegram=CFG['telegram'],api=A+'api/lead.php',minArea=CFG.get('min_area',8),img=A+'assets/img/',ga4=CFG['ga4'],preview=PRE,static=GH)
    js={x:v[t.i] for x,v in S.items()}|{'W':{x:v[t.i] for x,v in W.items()},'fm':{x:t('fm_'+x) for x in('std','f120','slab','mosaic')},'pt':{x:t('pt_'+x) for x in('straight','offset','diagonal','herringbone')},'tips':TIPS[t.i],'close':t('close'),'prev':t('prev'),'next':t('next'),'uah':t('uah'),'sqm':t('sqm'),'cw':{x:v[t.i] for x,v in CW.items()}}
    ts='<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' if CFG['turnstile_sitekey'] and not PRE else ''
    cs='<meta name="claude:search" content="Website for a tile installation crew with service pages, a cost calculator, project photos and a blog, in Ukrainian, Russian and English. Visitors compare before and after photos, estimate a tiling job and send a request. Blue and orange with a tiler mascot, a picture-based price quiz, rendered tile-size and pattern viewers, a city district map and a different layout for every service.">' if PRE else ''
    return f'''<!DOCTYPE html>
<html lang="{l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title)}</title>{cs}
<meta name="description" content="{esc(p['D'])}">{seo}
<meta property="og:type" content="{'article' if k in POSTS else 'website'}"><meta property="og:site_name" content="{t('brand')}"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(p['D'])}"><meta property="og:url" content="{u}"><meta property="og:image" content="{ogi}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="{loc}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#100e0c">
<link rel="icon" href="{A}assets/favicon.ico" sizes="48x48"><link rel="icon" href="{A}assets/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{A}assets/apple-touch-icon.png"><link rel="preload" href="{A}assets/fonts/noto-serif-display-{'latin' if l=='en' else 'cyrillic'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{A}assets/site.css?v={VER}">
{'' if nf else f'<script type="application/ld+json">{schema(k,t)}</script>'}{ts}</head>
<body><a class="skip" href="#main">{t('skip')}</a>{header(k,t)}
<main id="main">{m or main(k,t)}</main>
{footer(t)}
<script type="application/json" id="strings">{json.dumps(js,ensure_ascii=False).replace('<','\\u003c')}</script>
<script>window.PUA={json.dumps(C)}</script><script src="{A}assets/site.js?v={VER}" defer></script></body></html>'''
if __name__=='__main__':
    shutil.rmtree(OUT,ignore_errors=True); shutil.copytree(ROOT/'assets',OUT/'assets')
    for f in('site.css','site.js'): shutil.copy(ROOT/'static'/f,OUT/'assets'/f)
    (OUT/'assets/logo.svg').write_text(LOGO.replace('currentColor','#222a33').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))
    n=0
    for l in L:
        for k in P[l]:
            f=OUT/url(l,k) if PRE else OUT/path(l,k).strip('/')/'index.html'
            f.parent.mkdir(parents=True,exist_ok=True); f.write_text(page(k,l)); n+=1
    if PRE:
        shutil.copy(OUT/'uk-home.html',OUT/'index.html'); (OUT/'pages').mkdir()
        for l in L:
            d={}
            for f in sorted(OUT.glob(l+'-*.html')):
                h=f.read_text(); d[f.stem]=re.search('<title>.*?</title>',h)[0]+h[h.index('<header'):h.index('<script>window.PUA')]; f.unlink()
            (OUT/f'pages/{l}.json').write_text(json.dumps(d,ensure_ascii=False,indent=0))
    else:
        import cv2
        (OUT/'assets/og').mkdir(exist_ok=True)
        for q in OG:
            a=cv2.imread(str(ROOT/f'assets/img/{q}.webp'));h,w=a.shape[:2];z=max(1200/w,630/h);a=cv2.resize(a,(round(w*z)+1,round(h*z)+1),interpolation=cv2.INTER_AREA);y=(a.shape[0]-630)//2;x0=(a.shape[1]-1200)//2;cv2.imwrite(str(OUT/f'assets/og/{q}.jpg'),a[y:y+630,x0:x0+1200],[cv2.IMWRITE_JPEG_QUALITY,80])
        shutil.copy(ROOT/'assets/favicon.ico',OUT/'favicon.ico')
        t=T('uk'); (OUT/'404.html').write_text(page('home','uk',f'<section class="h-min"><div class="t"><h1>{t("h404")}</h1><div class="row"><a class="btn" href="{A}">{P["uk"]["home"]["N"]}</a><a class="btn ln" href="{url("uk","services")}">{t("services")}</a></div></div></section>',True))
        sm=''.join(f'<url><loc>{DOM+path(l,k)}</loc><lastmod>{DATE}</lastmod>'+''.join(f'<xhtml:link rel="alternate" hreflang="{x}" href="{DOM+path(x,k)}"/>' for x in alts(k))+f'<xhtml:link rel="alternate" hreflang="x-default" href="{DOM+path("uk",k)}"/><image:image><image:loc>{DOM}/assets/og/{OGP(k)}.jpg</image:loc></image:image></url>\n' for l in L for k in P[l])
        (OUT/'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n{sm}</urlset>\n')
        (OUT/'robots.txt').write_text(f'User-agent: *\nDisallow: /api/\n\nSitemap: {DOM}/sitemap.xml\n')
        if GH: (OUT/'.nojekyll').write_text(''); print(OUT,n,'pages'); sys.exit()
        shutil.copytree(ROOT/'static/api',OUT/'api'); shutil.copy(ROOT/'rates.json',OUT/'api/rates.json'); shutil.copy(ROOT/'static/htaccess',OUT/'.htaccess')
    print(OUT,n,'pages')
    if MISS: print('НЕМА УКРАЇНСЬКОГО ПЕРЕКЛАДУ:',len(MISS)); Path('/tmp/miss.json').write_text(json.dumps(sorted(MISS),ensure_ascii=False,indent=0))
