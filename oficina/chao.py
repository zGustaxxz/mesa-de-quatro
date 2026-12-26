# Pinta o chão do campo (chao.webp) e o pergaminho do fundo (papel.webp).
import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(5)
def ruido(w,h,q,seed):
    r=np.random.default_rng(seed); n=r.random((h//q+3,w//q+3)).astype(np.float32)
    y,x=np.mgrid[0:h,0:w].astype(np.float32); y/=q; x/=q; i=y.astype(int); j=x.astype(int); f=y-i; g=x-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (n[i,j]*(1-g)+n[i,j+1]*g)*(1-f)+(n[i+1,j]*(1-g)+n[i+1,j+1]*g)*f
def fbm(w,h,q,seed): return sum(ruido(w,h,max(2,q>>k),seed+k)*.5**(k+1) for k in range(5))
def cor(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)
W,H=1120,1840; U=W/11.2
y,x=np.mgrid[0:H,0:W].astype(np.float32); X=(x-W/2)/U; Z=(y-H/2)/U
wx=X+(fbm(W,H,90,1)-.5)*.35; wz=Z+(fbm(W,H,90,11)-.5)*.35
# lajes: fileiras com junta torta, tamanho variado
def lajes(wx,wz,a,b,seed):
    r=np.random.default_rng(seed); off=r.random(400); row=np.floor(wz/b).astype(int); u=wx/a+off[row%400]*3; col=np.floor(u).astype(int); fu=u-col; fv=wz/b-row
    jit=r.random((97,89)); cid=jit[row%97,col%89]; e=np.minimum(np.minimum(fu,1-fu)*a,np.minimum(fv,1-fv)*b); lx=(fu-.5); ly=(fv-.5); return e,cid,lx,ly
e,cid,lx,ly=lajes(wx,wz,.82,.56,3)
caminho=np.minimum(np.abs(np.abs(X)-2.85),np.where((np.abs(np.abs(Z)-7.0)<.9)&(np.abs(X)<2.85),np.abs(np.abs(Z)-7.0)*1.0,9))
caminho=np.where(np.abs(Z)>7.9,9,caminho); k=1/(1+np.exp((caminho-.82+(fbm(W,H,40,21)-.5)*.5)*14))
e2,cid2,lx2,ly2=lajes(wx,wz,.46,.4,8)
E=np.where(k>.5,e2,e); C=np.where(k>.5,cid2,cid); LX=np.where(k>.5,lx2,lx); LY=np.where(k>.5,ly2,ly)
alt=np.clip(E/.055,0,1); alt=alt*alt*(3-2*alt)
n1=fbm(W,H,64,31); n2=fbm(W,H,16,41); n3=ruido(W,H,2,51)
base=cor('#7f7a80')[None,None]*(1-k[...,None])+cor('#b9a78d')[None,None]*k[...,None]
c=base*(.80+.30*C[...,None])*(.80+.38*n1[...,None])*(.88+.24*n2[...,None])
c*= (1+(-LY*.16-LX*.08))[...,None]
# rachaduras
rr=np.abs(fbm(W,H,120,61)-.5); rach=np.clip(1-rr/.0035,0,1)*(n1>.52); c*=(1-.5*rach)[...,None]
junta=cor('#38323a'); c=junta*(1-alt[...,None])+c*alt[...,None]
# brilho na aresta de cima, sombra na de baixo
gy=np.gradient(alt,axis=0); gx=np.gradient(alt,axis=1); c+= (np.clip(gy+gx*.6,-.3,.3)*95)[...,None]
# musgo nas juntas e capim nas beiradas e em ilhas
borda=np.minimum(5.6-np.abs(X),9.2-np.abs(Z)); g=fbm(W,H,110,71)*1.15+n2*.35
ilha=np.clip((g-.98)*7,0,1)*(1-k); beira=np.clip((1.0-borda+(n1-.5)*1.8)*2.4,0,1)*(1-k*.8); rio=np.clip((1.28-np.abs(Z)+(n1-.5)*.9)*4,0,1)*(1-k)
mus=np.clip((1-alt)*np.clip((n1-.42)*6,0,1),0,1)*.75
gr=np.maximum(np.maximum(ilha,beira),rio); fol=ruido(W,H,3,81)*.5+ruido(W,H,6,82)*.5
fio=np.clip(np.sin(x*1.9+n2*22)*.5+.5,0,1); verde=(cor('#4c6b2f')*(1-fol[...,None])+cor('#8fb04f')*fol[...,None])*(.78+.32*n1[...,None])*(.86+.2*fio[...,None])
gd=np.clip((gr-.35+(fol-.5)*.6)*5,0,1); som=np.clip(np.roll(gd,(-5,-3),(0,1))-gd,0,1); c*=(1-.35*som)[...,None]; c=c*(1-gd[...,None])+verde*gd[...,None]; c=c*(1-mus[...,None])+cor('#566b35')*(.75+.5*n2[...,None])*mus[...,None]
# florzinhas
for i in range(120):
    a,b=rng.integers(8,W-8),rng.integers(8,H-8)
    if gd[b,a]<.9: continue
    q=[cor('#f4ead0'),cor('#e8b33a'),cor('#d96a5a')][i%3]
    for dx,dy in ((0,0),(3,0),(-3,0),(0,3),(0,-3)): c[b+dy-1:b+dy+2,a+dx-1:a+dx+2]=q*(.75 if dx==dy==0 else 1)
# brasão de pedra no chão, diante de cada castelo
for s in (-1,1):
    d=np.hypot(X,Z-s*4.0); an=np.arctan2(X,Z-s*4.0); anel=(np.abs(d-1.35)<.035)|(np.abs(d-1.12)<.02)|((np.abs(d-1.23)<.07)&(np.sin(an*24)>.55)); c=np.where(anel[...,None]&(gd<.4)[...,None],c*.62+cor('#c9a24a')*.30,c)
# leito do rio e margem
m=np.clip((.80-np.abs(Z)-(n2-.5)*.10)*16,0,1); c=c*(1-m[...,None])+cor('#173844')*(.7+.5*n1[...,None])*m[...,None]
v=np.clip(borda/1.6,0,1); c*=(.78+.22*v)[...,None]; c*=(.965+.07*n3)[...,None]
Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save('../chao.webp',quality=78,method=6)
# pergaminho com nuvens de nanquim
W=H=1024; y,x=np.mgrid[0:H,0:W].astype(np.float32)
def per(q,s):
    a=fbm(W,H,q,s); f=np.clip((x-W*.8)/(W*.2),0,1); a=a*(1-f)+np.roll(a,W-int(W*.8),1)*f if False else a; return a
p=cor('#eadcbd')*(.86+.22*per(200,1)[...,None])*(.95+.1*per(12,7)[...,None]); p*=(1-.05*(ruido(W,H,2,9)>.86))[...,None]
d=np.hypot(x-W/2,y-H/2)/(W/2); nv=per(150,15)+per(60,33)*.35-.36+np.clip(d-.52,0,1)*.62; am=np.clip((nv-.42)*7,0,1); dentro=np.clip((nv-.5)*3.4,0,1)
tr=np.clip(1-np.abs(nv-.44)/.016,0,1); ink=cor('#2a211c'); p=p*(1-.34*am[...,None])+cor('#8d7f6a')*(.34*am)[...,None]; p=p*(1-(.55*dentro*per(40,77))[...,None])+ink*(.55*dentro*per(40,77))[...,None]; p=p*(1-.7*tr[...,None])+ink*.7*tr[...,None]
Image.fromarray(np.clip(p,0,255).astype(np.uint8)).save('../papel.webp',quality=70,method=6)
