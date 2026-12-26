# Pinta o chão (chao-<mapa>.webp) e o entorno (fundo-<mapa>.webp) de cada mapa. python3 mapas.py [nomes...]
# Regra da casa: chão calmo, pouco contraste, dois caminhos claros até as pontes. O detalhe fica na beirada.
import sys, os
import numpy as np
from PIL import Image
AQ=os.path.dirname(os.path.abspath(__file__))
LX,LZ,PON,RIO=6.5,10.8,3.35,.8           # meia largura e meio comprimento da laje, ponte e rio, iguais aos do jogo
W,H=1040,1728; U=W/(LX*2)
def ruido(w,h,q,s):
    r=np.random.default_rng(s); n=r.random((int(h//q)+3,int(w//q)+3)).astype(np.float32)
    y,x=np.mgrid[0:h,0:w].astype(np.float32); y/=q; x/=q; i=y.astype(int); j=x.astype(int); f=y-i; g=x-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (n[i,j]*(1-g)+n[i,j+1]*g)*(1-f)+(n[i+1,j]*(1-g)+n[i+1,j+1]*g)*f
def fbm(w,h,q,s): return sum(ruido(w,h,max(2,q>>k),s+k)*.5**(k+1) for k in range(4))/.9375
def cor(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)
def mis(a,b,k): return a*(1-k[...,None])+b*k[...,None]
def sua(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
y,x=np.mgrid[0:H,0:W].astype(np.float32); X=(x+.5-W/2)/U; Z=(y+.5-H/2)/U; AX=np.abs(X); AZ=np.abs(Z)
N1=fbm(W,H,150,1); N2=fbm(W,H,40,7); G=ruido(W,H,2,3)
wx=X+(N2-.5)*.14; wz=Z+(fbm(W,H,40,27)-.5)*.14
# caminho: faixa até cada ponte que vira para o castelo
cam=np.abs(np.abs(wx)-PON); liga=np.where(np.abs(wx)<PON,np.abs(np.abs(wz)-8.35),9); canto=np.hypot(np.abs(wx)-PON,np.maximum(np.abs(wz)-8.35,0))
CAM=np.minimum(np.where(np.abs(wz)<8.35,cam,canto),liga)
TOR=np.minimum(np.hypot(AX-PON,AZ-6.35)-1.15,np.hypot(X,AZ-8.35)-1.6)     # praça em volta das torres
BOR=np.minimum(LX-AX,LZ-AZ)
def caixa(a,b,r): return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-r
def lajes(a,b,s,u=None,v=None,meio=.5):
    u=wx if u is None else u; v=wz if v is None else v; r=np.random.default_rng(s); lin=np.floor(v/b).astype(int); q=u/a+(lin%2)*meio; col=np.floor(q).astype(int); f=np.abs(q-col-.5)*a*2; g=np.abs(v/b-lin-.5)*b*2
    d=-caixa(f-(a-.16),g-(b-.16),.16)/2; return d,r.random((97,89))[lin%97,col%89]   # distância à junta, sorteio da laje
def pedra(c,d,sr,junta,var=.10,rel=16,larg=.028):
    m=sua(d,larg*.4,larg*1.7); p=c*(1-var/2+var*sr)[...,None]*(.95+.10*N2)[...,None]; gy=np.gradient(m,axis=0)+np.gradient(m,axis=1)*.5; return mis(np.broadcast_to(junta,p.shape),p,m)+(np.clip(gy,-.3,.3)*rel*3)[...,None]
def xadrez(t=1.5): return ((np.floor(X/t+100)+np.floor(Z/t+100))%2)
def salva(c,n,v=.12,q=80):
    c=c*(1-v+v*np.clip(BOR/1.5,0,1))[...,None]*(.985+.03*G)[...,None]; Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(f'{AQ}/../chao-{n}.webp',quality=q,method=6)
def leito(c,cl,larg=RIO+.12): return mis(c,np.broadcast_to(cor(cl),c.shape),sua(larg-AZ-(N2-.5)*.18,0,.08))
def margem(c,cl,k=.55,larg=RIO+.42): return mis(c,np.broadcast_to(cor(cl),c.shape),sua(larg-AZ-(N2-.5)*.4,0,.25)*k)
def sombra_cam(c,m,k=.16): s=np.roll(m,(6,4),(0,1)); return c*(1-k*np.clip(s-m,0,1))[...,None]
def grama(a,b,t=1.5,k=.07): c=mis(np.broadcast_to(cor(a),(H,W,3)),cor(b),sua(N1,.35,.7)); return c*(1-k/2+k*xadrez(t))[...,None]*(.97+.06*N2)[...,None]
def pontos(c,masc,cores,n,r0,r1,s,alto=0):
    r=np.random.default_rng(s); 
    for i in range(n):
        a,b=r.integers(6,W-6),r.integers(6,H-6)
        if masc[b,a]<.9: continue
        R=r.uniform(r0,r1); k=int(R+2); ys=slice(max(0,b-k),b+k+1); xs=slice(max(0,a-k),a+k+1); d=np.hypot(x[ys,xs]-a,y[ys,xs]-b); m=np.clip(R-d+.5,0,1); c[ys,xs]=mis(c[ys,xs],cor(cores[i%len(cores)]),m)
    return c

def castelo():
    c=grama('#7fa656','#8fb562'); m=sua(.82-CAM+(N2-.5)*.22,0,.1); p=sua(.0-TOR+(N2-.5)*.2,0,.1); m=np.maximum(m,p); d,s=lajes(.72,.5,3)
    c=sombra_cam(c,m); c=mis(c,pedra(cor('#cdbd9c'),d,s,cor('#a8997a')),m); c=margem(c,'#c9b98c',.5); c=leito(c,'#2b6f86')
    livre=(1-m)*(BOR<1.1)*(AZ>1.6); c=pontos(c,livre,['#f6efd8','#f0c84a','#e98a7a'],900,2.2,3.4,5); return c,.14
def gelo():
    c=mis(np.broadcast_to(cor('#dfeaf4'),(H,W,3)),cor('#f3f8fc'),sua(N1,.3,.7)); on=np.sin((X*.6+Z*1.0+N1*3)*4.2)*.5+.5; c=c*(1-.028*on)[...,None]; m=sua(.80-CAM+(N2-.5)*.26,0,.12); m=np.maximum(m,sua(-TOR+(N2-.5)*.2,0,.12)); d,s=lajes(.78,.56,4)
    c=sombra_cam(c,m,.10); c=mis(c,pedra(cor('#b4cfe2'),d,s,cor('#93b3cb'),.08,14),m); c=margem(c,'#c4dcec',.6); c=leito(c,'#3b7fa6'); return c,.10
def vulcao():
    d,s=lajes(1.5,1.06,6); c=pedra(cor('#57505c'),d,s,cor('#443d49'),.09,9,.03); m=sua(.80-CAM+(N2-.5)*.18,0,.1); m=np.maximum(m,sua(-TOR+(N2-.5)*.16,0,.1)); d2,s2=lajes(.74,.52,8); c=sombra_cam(c,m); c=mis(c,pedra(cor('#8d7f7c'),d2,s2,cor('#6c5f5f'),.09,12),m)
    # brasa só nas juntas da beirada
    q=sua(1.5-BOR+(N1-.5)*1.6,0,.7)*(1-m)*sua(.05-d,0,.04); c=c+cor('#ff7a28')*(q*.95)[...,None]; c=c+cor('#ff6a20')*(sua(1.1-BOR,0,1.1)*(1-m)*.10)[...,None]; c=margem(c,'#2e2730',.6); c=c+cor('#ff6a1e')*(sua(1.5-AZ,0,.7)*.16)[...,None]; c=leito(c,'#b43a0e'); return c,.10
def praia():
    c=mis(np.broadcast_to(cor('#e6cd98'),(H,W,3)),cor('#efdcae'),sua(N1,.3,.7)); r=np.sin((Z*1.0+N1*2.2+X*.12)*9)*.5+.5; c=c*(1-.035*r)[...,None]; m=sua(caixa(np.where(np.abs(Z)<8.35,np.abs(AX-PON),9)-.74,AZ-8.3,.02)*-1,0,.03); t,s=lajes(6,.34,5,X-PON*np.sign(X),Z,0); mm=np.maximum(m,sua(-TOR,0,.06)); veio=np.sin((X*30+N1*9))*.5+.5
    c=sombra_cam(c,mm,.18); c=mis(c,pedra(cor('#c99a66'),t,s,cor('#94693f'),.13,10,.022)*(1-.04*veio)[...,None],mm); ag=sua(1.45-AZ-(N1-.5)*.7,0,.35)*(1-mm); c=mis(c,np.broadcast_to(cor('#cfae76'),c.shape),ag*.75); c=leito(c,'#2f9fae')
    e=sua(.55-BOR+(N1-.5)*.9,0,.25)*(1-mm); c=mis(c,np.broadcast_to(cor('#79c9c4'),c.shape),e*.9); c=mis(c,np.broadcast_to(cor('#fff8e6'),c.shape),np.clip(1-np.abs(e-.4)/.3,0,1)*.7*(1-mm)); c=pontos(c,(1-mm)*(1-e)*(AZ>1.9)*(BOR<1.6),['#fff4e0','#f2a58c','#ffffff'],500,2,3.6,9); return c,.06
def mesa():
    c=mis(np.broadcast_to(cor('#2f7a58'),(H,W,3)),cor('#378864'),sua(N1,.3,.7))*(.97+.06*ruido(W,H,3,5))[...,None]; ln=lambda d,l:np.clip((l-np.abs(d))*U+.5,0,1); ouro=np.broadcast_to(cor('#d9b45c'),c.shape)
    # casas do tabuleiro no caminho, em creme e vinho
    cd=np.where(AZ<8.35,np.abs(AX-PON),9); m=sua(.62-np.minimum(cd,np.where(AX<PON+.62,np.abs(AZ-8.35),9)),0,.02); hor=(np.abs(AZ-8.35)<.62)&(AX<PON-.62); k=np.where(hor,np.floor((AX+.41)/.82),np.floor((AZ-.94)/.82)); fr=np.where(hor,(AX+.41)/.82,(AZ-.94)/.82)%1; a=(k%2)
    casas=mis(np.broadcast_to(cor('#efe2c4'),c.shape),cor('#d8b98c'),a); casas=mis(casas,cor('#b89464'),np.clip(1-np.minimum(fr,1-fr)*.82*U/1.3,0,1)); c=mis(c,casas,m); bd=np.minimum(cd,np.where(AX<PON+.7,np.abs(AZ-8.35),9)); c=mis(c,ouro,ln(bd-.68,.035)*(AZ>1.0)*.9)
    c=mis(c,ouro,ln(BOR-.62,.03)*.85); c=mis(c,ouro,ln(BOR-.74,.012)*.6)
    # losangos no centro de cada lado
    for t,f in ((1.35,.03),(1.12,.014)): c=mis(c,ouro,ln(AX*.8+np.abs(AZ-4.1)*.62-t*.72,f)*.55)
    q=sua(-TOR+.02,0,.03); c=mis(c,np.broadcast_to(cor('#285f4a'),c.shape),q*(1-m)); c=mis(c,ouro,ln(TOR,.03)*.8*(1-m)); md=sua(.42-BOR,0,.02); veio=np.sin(np.where(LX-AX<LZ-AZ,X*70+N1*6,Z*70+N1*6)+N2*5)*.5+.5; c=mis(c,np.broadcast_to(cor('#7d4c2c'),c.shape)*(.9+.14*veio)[...,None],md)
    c=margem(c,'#235c46',.8,RIO+.3); c=mis(c,ouro,ln(AZ-RIO-.2,.03)*(1-md)); c=leito(c,'#1c4a5e',RIO+.1); return c,.06
def estrelas():
    d,s=lajes(1.7,1.7,6,X+.85,Z,0); c=pedra(cor('#473f7e'),d,s,cor('#3a3269'),.07,7,.026); c=mis(c,cor('#5a4c9a'),sua(N1,.55,.9)*.4); m=sua(.76-np.minimum(np.where(AZ<8.35,np.abs(AX-PON),9),np.where(AX<PON+.76,np.abs(AZ-8.35),9)),0,.02); m=np.maximum(m,sua(-TOR,0,.02)); d2,s2=lajes(.76,.76,8,X+.03,Z,0)
    c=sombra_cam(c,m,.2); c=mis(c,pedra(cor('#857bc4'),d2,s2,cor('#6a5fac'),.08,9),m); bd=np.clip(1-np.abs(np.where(m>.5,1,0)-m)*2,0,1)
    r=np.random.default_rng(12); luz=np.zeros((H,W),np.float32)
    for q in (-1,1):                                  # constelação no pátio de cada lado
        p=[(-1.4,3.0),(-.6,3.7),(.2,3.3),(.9,4.1),(1.5,3.6),(.9,4.1),(.5,5.0),(-.5,5.2)]
        for i,(a,b) in enumerate(p):
            luz+=np.exp(-((X-a*q)**2+(Z-b*q)**2)/.0035)*.9+np.exp(-((X-a*q)**2+(Z-b*q)**2)/.03)*.25
            if i+1<len(p): A=np.array((a*q,b*q)); B=np.array(p[i+1])*q; v=B-A; t=np.clip(((X-A[0])*v[0]+(Z-A[1])*v[1])/(v@v),0,1); luz+=np.clip(1-np.hypot(X-A[0]-v[0]*t,Z-A[1]-v[1]*t)/.018,0,1)*.28
    c=c+cor('#e8e0ff')*(np.clip(luz,0,1)*.55*(1-m))[...,None]; c=pontos(c,(1-m)*(BOR<1.6),['#d8ceff','#ffffff'],260,1.2,2.4,4); c=c+cor('#8a6cff')*(sua(1.5-AZ,0,.7)*.18)[...,None]; c=leito(c,'#120c30',RIO+.06); return c,.12
def doce():
    c=grama('#a9dcc6','#bde8d2',1.5,.05); m=sua(.78-np.minimum(np.where(AZ<8.35,cam,canto),liga),0,.06); m=np.maximum(m,sua(-TOR+(N2-.5)*.1,0,.06)); fx=np.abs(((X+.39)/.52)%1-.5); fz=np.abs((Z/.52)%1-.5); w=sua(np.minimum(.5-fx,.5-fz),.05,.17); wf=mis(np.broadcast_to(cor('#e2a860'),c.shape),cor('#c08445'),w); wf=wf*(.97+.06*N2)[...,None]
    c=sombra_cam(c,m,.16); c=mis(c,wf,m); b=sua(.5-BOR+(np.sin(X*5)+np.sin(Z*5))*.09,0,.07); c=sombra_cam(c,b,.14); c=mis(c,np.broadcast_to(cor('#fff6f2'),c.shape),b); c=margem(c,'#fff2ec',.9,RIO+.34); c=leito(c,'#5a3020'); r=(1-m)*(BOR<1.9)*(BOR>.6)*(AZ>1.7); c=pontos(c,r,['#ffffff','#ff7fa6','#8fd8e8','#ffe07a','#b49cf0'],900,2.6,4,8); return c,.05
def relogio():
    veio=np.sin(X*34+N1*7+N2*3)*.5+.5; d,s=lajes(.62,3.1,21,X,Z,.37); c=pedra(cor('#a2764a'),d,s,cor('#6f4a2b'),.14,9,.02)*(1-.05*veio)[...,None]; ln=lambda q,l:np.clip((l-np.abs(q))*U+.5,0,1); ouro=np.broadcast_to(cor('#d9a94e'),c.shape); A2=np.where(AZ<8.35,np.abs(AX-PON),9); H2=np.where(AX<PON+.72,np.abs(AZ-8.35),9); bd=np.minimum(A2,H2); m=np.maximum(sua(.72-bd,0,.02),sua(-TOR,0,.02))
    d2,s2=lajes(.72,.72,22,X+.0,Z,0); lat=pedra(cor('#d8bd86'),d2,s2,cor('#a98c57'),.07,10,.022); c=sombra_cam(c,m,.22); c=mis(c,lat,m); c=mis(c,ouro,ln(bd-.76,.03)*(TOR>.05)*.9); c=mis(c,ouro,ln(TOR,.035)*(bd>.72)*.9)
    # mostrador no centro de cada lado
    for q in (-1,1):
        rx=X; rz=Z-q*4.35; r=np.hypot(rx,rz); an=np.arctan2(rx,-rz); fc=sua(1.62-r,0,.03); c=sombra_cam(c,fc,.2); c=mis(c,np.broadcast_to(cor('#efe0bd'),c.shape)*(.97+.05*N2)[...,None],fc); c=mis(c,ouro,ln(r-1.62,.07)); c=mis(c,cor('#8a6432'),ln(r-1.36,.012)*.7)
        for k in range(12):
            t=k*np.pi/6; u=rx*np.sin(t)-rz*np.cos(t); v=rx*np.cos(t)+rz*np.sin(t); g=.07 if k%3==0 else .035; c=mis(c,cor('#5b3a20'),np.clip((g-np.abs(v))*U+.5,0,1)*np.clip((.16-np.abs(u-1.2))*U+.5,0,1)*.85)
    c=margem(c,'#6b4527',.8,RIO+.3); c=mis(c,ouro,ln(AZ-RIO-.22,.035)); md=sua(.4-BOR,0,.02); c=mis(c,np.broadcast_to(cor('#6b4527'),c.shape)*(.9+.14*veio)[...,None],md); c=mis(c,ouro,ln(BOR-.42,.025)*.9); return leito(c,'#2a1c14',RIO+.08),.1
def assombrado():
    c=grama('#4f6a63','#5d7a6c',1.5,.05); m=sua(.80-CAM+(N2-.5)*.34,0,.1); m=np.maximum(m,sua(-TOR+(N2-.5)*.26,0,.1)); d,s=lajes(.70,.52,33); lj=pedra(cor('#a59cb8'),d,s,cor('#6f6784'),.13,15); falta=(s>.88); lj=mis(lj,cor('#6a6a72'),falta*.75); c=sombra_cam(c,m,.2); c=mis(c,lj,m); c=mis(c,cor('#8a7fb0'),sua(N1,.5,.85)*.22)
    for q in (-1,1):                                  # lua antiga no pátio
        r=np.hypot(X,(Z-q*4.3)); f=(1-m)*(.55+.45*N2); g=np.clip(1-np.abs(r-1.35)/.045,0,1)+np.clip(1-np.abs(r-1.12)/.02,0,1)*.8
        lua=np.minimum(.74-r,np.hypot(X-.34,Z-q*4.3+.16)-.62); g=np.maximum(g,np.clip(lua/.03,0,1)*.85)
        for k in range(8): a=k*np.pi/4; g=np.maximum(g,np.clip(1-np.hypot(X-np.sin(a)*.95,Z-q*4.3-np.cos(a)*.95)/.05,0,1))
        c=c+cor('#9af0c0')*(np.clip(g,0,1)*f*.30)[...,None]
    c=pontos(c,(1-m)*(BOR<1.5)*(AZ>1.6),['#e88a3a','#c9b8e8','#7fa08a','#b8643a'],620,2,3.8,19); c=margem(c,'#3d4a52',.65); c=c+cor('#8affc0')*(sua(1.4-AZ,0,.7)*.09)[...,None]; return leito(c,'#1f5a54'),.16
def mar():
    r=np.sin((Z*1.1+N1*2.6+X*.25)*7)*.5+.5; c=mis(np.broadcast_to(cor('#63b3a6'),(H,W,3)),cor('#7cc5b2'),sua(N1,.3,.7)); c=c*(1-.03*r)[...,None]; m=sua(.80-CAM+(N2-.5)*.22,0,.1); m=np.maximum(m,sua(-TOR+(N2-.5)*.2,0,.1)); d,s=lajes(.74,.56,41); c=sombra_cam(c,m,.16); c=mis(c,pedra(cor('#e6cb9c'),d,s,cor('#b39468'),.10,12),m)
    cx=np.abs(fbm(W,H,70,51)-.5); cy=np.abs(fbm(W,H,58,61)-.5); luz=np.clip(1-np.minimum(cx,cy)/.03,0,1); c=c+cor('#ffffff')*(luz*.10*sua(fbm(W,H,160,71),.35,.6))[...,None]   # luz dançando no fundo
    for q in (-1,1):                                  # concha grande no pátio
        rx=X; rz=(Z-q*4.7)*q; r=np.hypot(rx,rz); an=np.arctan2(rx,-rz); on=np.abs(np.sin(an*5.2)); f=sua(1.35+.07*on-r,0,.03)*(np.abs(an)<1.18); g=np.clip(1-on/.16,0,1)*(r>.2); c=mis(c,cor('#d8f0dc'),f*.42*(1-m)); c=mis(c,cor('#5fa89c'),f*g*.45*(1-m))
    c=pontos(c,(1-m)*(BOR<1.6)*(AZ>1.6),['#ff9f8a','#fff2dc','#ffd27a','#d9a0e0'],700,2.2,4.2,29); c=margem(c,'#4f9fa0',.6); return leito(c,'#125a7a'),.08
# entorno: cor calma, mais escura ou mais clara para longe, com poucas formas do tema
def fundo(n,centro,longe,f=None):
    w=768; yy,xx=np.mgrid[0:w,0:w].astype(np.float32); d=np.hypot(xx-w/2,yy-w/2)/(w/2); c=mis(np.broadcast_to(cor(centro),(w,w,3)),cor(longe),sua(d,.15,.8)); a=fbm(w,w,200,31); b=fbm(w,w,60,41); c=c*(.95+.10*a)[...,None]
    if f: c=f(c,xx,yy,d,a,b,w)
    c=c*(.99+.02*ruido(w,w,2,1))[...,None]; Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(f'{AQ}/../fundo-{n}.webp',quality=72,method=6)
def f_copas(c,xx,yy,d,a,b,w): m=sua(a+b*.5,.72,.80); return mis(c,cor('#6b9150'),m*.55)
def f_gelo(c,xx,yy,d,a,b,w): e=np.abs(b-.5); return mis(c,cor('#ffffff'),np.clip(1-e/.012,0,1)*.35*sua(a,.4,.6))
def f_lava(c,xx,yy,d,a,b,w): e=np.abs(b-.5); return c+cor('#ff6a1c')*(np.clip(1-e/.022,0,1)**2*.75*sua(a,.42,.6)+np.clip(1-e/.09,0,1)*.13*sua(a,.42,.6))[...,None]
def f_mar(c,xx,yy,d,a,b,w): e=np.abs((b*1.0+a*.6)%.16-.08); return mis(c,cor('#ffffff'),np.clip(1-e/.012,0,1)*.13)
def f_madeira(c,xx,yy,d,a,b,w): t=np.floor(yy/96); v=np.sin(yy*.9+np.sin(xx*.012+t*2)*5+b*9)*.5+.5; j=np.minimum(yy%96,96-yy%96); r=np.random.default_rng(3).random(20)[t.astype(int)]; return c*(.93+.07*v)[...,None]*(.93+.12*r)[...,None]*(1-.35*np.clip(1-j/1.6,0,1))[...,None]
def f_ceu(c,xx,yy,d,a,b,w):
    c=mis(c,cor('#6a48b8'),sua(a+b*.35,.62,.95)*.5); c=mis(c,cor('#c060b0'),sua(b+a*.4,.86,1.05)*.35); r=np.random.default_rng(6)
    for i in range(420): p,q=r.integers(4,w-4,2); k=r.random()**3; g=np.exp(-((xx[q-3:q+4,p-3:p+4]-p)**2+(yy[q-3:q+4,p-3:p+4]-q)**2)/(.5+k*.9)); c[q-3:q+4,p-3:p+4]+=(g*(60+150*k))[...,None]
    return c
def f_doce(c,xx,yy,d,a,b,w): l=np.floor((xx+yy)/64)%2; return c*(1-.035*l)[...,None]
def f_tabuas(c,xx,yy,d,a,b,w):
    t=np.floor(xx/64); v=np.sin(xx*.8+b*8)*.5+.5; j=np.minimum(xx%64,64-xx%64); c=c*(.94+.06*v)[...,None]*(1-.4*np.clip(1-j/1.8,0,1))[...,None]
    for (p,q,R,n) in ((120,170,120,18),(650,210,95,14),(90,600,100,16),(690,620,130,20),(380,60,80,12),(400,715,85,14)):
        r=np.hypot(xx-p,yy-q); an=np.arctan2(yy-q,xx-p); e=R*(1+.09*np.clip(np.sin(an*n)*3,-1,1)); m=np.clip(e-r,0,1)*np.clip(r-R*.62,0,1); m=np.maximum(m,np.clip(R*.22-r,0,1)); m=np.maximum(m,np.clip(R*.08-np.abs(np.sin(an*2.5))*r,0,1)*(r<R*.7)); c=mis(c,cor('#7d5a30'),m*.55)
    return c
def f_nevoa(c,xx,yy,d,a,b,w): return mis(c,cor('#8f86b8'),sua(a+b*.5,.6,.95)*.4)
def f_fundo(c,xx,yy,d,a,b,w): e=np.abs(b-.5); return mis(c,cor('#dffcf4'),np.clip(1-e/.02,0,1)*.22*sua(a,.35,.6))
F={'castelo':('#a9c27c','#8fb065',f_copas),'gelo':('#a9cbe0','#dcebf5',f_gelo),'vulcao':('#3a3038','#241c22',f_lava),'praia':('#5cc0c8','#3aa0b8',f_mar),'mesa':('#6d4229','#4a2a1a',f_madeira),'estrelas':('#2c2160','#140e34',f_ceu),'doce':('#e9a9bd','#d98aa6',f_doce),'relogio':('#4a3220','#2c1c12',f_tabuas),'assombrado':('#4a4668','#2a2744',f_nevoa),'mar':('#2f8fa0','#155a78',f_fundo)}
for n in (sys.argv[1:] or F): salva(globals()[n]()[0],n,globals()[n]()[1] if False else {'castelo':.14,'gelo':.1,'vulcao':.1,'praia':.06,'mesa':.06,'estrelas':.12,'doce':.05,'relogio':.1,'assombrado':.16,'mar':.08}[n]); fundo(n,*F[n]); print(n,os.path.getsize(f'{AQ}/../chao-{n}.webp')//1024,os.path.getsize(f'{AQ}/../fundo-{n}.webp')//1024,'KB')
