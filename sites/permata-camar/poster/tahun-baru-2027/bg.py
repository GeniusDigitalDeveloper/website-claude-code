import numpy as np, sys
from PIL import Image, ImageFilter
rng=np.random.default_rng(7)
src=Image.open('asal.jpg').convert('RGB').resize((2400,1350),Image.LANCZOS)
a=(np.asarray(src,np.float32)/255)**2.2; H,W,_=a.shape; k=W/1600
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); xx/=k; yy/=k
# cahaya: (x,y,jejari,kuasa,warna)
W_=(1,.62,.27); C=(.75,.88,1.0); L=[]
L+=[(x,412,34,2.6,W_) for x in range(285,560,38)]+[(x,378,22,1.8,W_) for x in range(300,560,42)]+[(412,425,60,3.2,W_)]
L+=[(x,462,36,2.4,W_) for x in range(775,1020,40)]+[(x,134,24,2.4,W_) for x in range(1015,1240,50)]+[(x,178,34,1.9,W_) for x in range(930,1100,45)]
L+=[(x,476,40,2.4,W_) for x in range(1165,1340,42)]+[(x,846,44,2.4,W_) for x in range(1165,1480,48)]+[(1080,640,50,1.8,W_)]
L+=[(x,y,40,2.2,W_) for x,y in ((470,820),(330,880),(505,760),(140,655),(560,640),(660,812),(745,905),(1180,320),(1215,318),(1310,290),(680,105),(740,105),(640,105))]
L+=[(950,600,150,1.5,C),(980,800,170,1.5,C),(300,500,150,1.1,W_),(700,300,120,.8,W_),(690,560,90,.9,W_),(110,400,90,1.3,W_),(40,620,90,1.3,W_),(860,140,120,1.1,W_),(740,720,110,.9,W_),(220,250,90,.9,W_),(1420,540,80,.8,W_),(330,40,90,1.2,W_)]
lit=np.zeros_like(a)
for x,y,r,p,c in L:
    d2=((xx-x)**2+((yy-y)*1.25)**2)/(r*r); lit+=(p*.55/(1+d2*1.5)**2)[...,None]*np.array(c,np.float32)
amb=np.array([.060,.095,.215],np.float32)*(.8+.35*np.clip(1-yy/900,0,1))[...,None]   # cahaya langit / bunga api
# rona bunga api jatuh ke bumbung
amb=amb+np.array([.16,.045,.075],np.float32)*np.exp(-(((xx-330)/420)**2+((yy-160)/330)**2))[...,None]+np.array([.13,.085,.03],np.float32)*np.exp(-(((xx-1230)/420)**2+((yy-160)/330)**2))[...,None]
g=a.mean(2,keepdims=True); alb=g*.35+a*.65
n=alb*(amb*.80+lit*1.25)*1.95
# mentol + bloom
b=np.zeros_like(a)
for x,y,r,p,c in L:
    if r<=60: d2=((xx-x)**2+(yy-y)**2)/4.0; b+=(np.exp(-d2)*1.1)[...,None]*np.array((1,.8,.5),np.float32)
for x,y in ((110,392),(28,590),(1030,517),(1098,792),(341,12),(737,12)): b+=(np.exp(-((xx-x)**2+(yy-y)**2)/7)*3)[...,None]*np.array((1,.9,.72),np.float32)
def blur(z,r):
    R=int(r*3); q=np.exp(-.5*(np.arange(-R,R+1)/r)**2); q/=q.sum(); h,w=z.shape[:2]
    fw=np.fft.rfft(q,w+2*R)[None,:,None]; fh=np.fft.rfft(q,h+2*R)[:,None,None]
    z=np.fft.irfft(np.fft.rfft(z,w+2*R,axis=1)*fw,w+2*R,axis=1)[:,R:R+w]
    return np.fft.irfft(np.fft.rfft(z,h+2*R,axis=0)*fh,h+2*R,axis=0)[R:R+h].astype(np.float32)
n=n+b+blur(b,7)*1.9+blur(b,26)*3.2+blur(np.clip(n-.45,0,None),14)*.6
def sky(w,h,hz):
    y=np.linspace(0,h/hz,h,dtype=np.float32)[:,None,None]; t=np.clip(y,0,1)
    st=[(0,(.0015,.003,.014)),(.45,(.004,.008,.040)),(.78,(.014,.014,.080)),(1,(.085,.032,.085))]
    s=np.zeros((h,1,3),np.float32)
    for (p0,c0),(p1,c1) in zip(st,st[1:]):
        f=np.clip((t-p0)/(p1-p0),0,1); m=(t>=p0)&(t<=p1); s=np.where(m,np.array(c0)*(1-f)+np.array(c1)*f,s)
    s=np.repeat(s,w,1).astype(np.float32)
    N=int(w*h/5200); X=rng.integers(0,w,N); Y=(rng.random(N)**1.3*hz*.92).astype(int); s[Y,X]+=(rng.random((N,1))**5*1.2+.05)*np.array((.85,.92,1.0))
    return s
def bina(w,h,top,ph,x0,pw,out):
    im=np.stack([np.asarray(Image.fromarray(n[...,i]).resize((pw,ph),Image.LANCZOS),np.float32) for i in range(3)],2)
    im=np.clip(im,0,None)[:h-top,x0:x0+w]; s=sky(w,h,top+ph*.07)
    X=np.arange(w); tl=np.zeros(w)   # garis pokok di ufuk
    for f,am in ((3,26),(9,16),(31,11),(90,8),(260,5)):
        kn=rng.random(f+3); tl+=np.interp(X/w*(f+1),np.arange(f+3),kn)*am
    tl*=h/1700; Y=np.arange(h)[:,None]; hz=top+ph*.075
    tree=np.clip((Y-(hz-tl[None,:]))/2.5,0,1)[...,None]
    s=s*(1-tree)+np.array((.010,.013,.040))*tree
    f=np.zeros((h,1,1),np.float32); z=np.clip((np.arange(h)-(top+ph*.045))/(ph*.17),0,1); f[:,0,0]=z*z*(3-2*z)
    full=np.zeros_like(s); full[top:top+im.shape[0]]=im
    o=s*(1-f)+full*f
    haze=np.exp(-((np.arange(h)-hz)/(ph*.085))**2)[:,None,None]*np.array((.024,.013,.036)); o=o+haze
    o=1-np.exp(-o*1.55); o=np.clip(o,0,1)**(1/2.2)
    o+=rng.normal(0,.006,o.shape[:2])[...,None]
    Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(out,quality=95)
bina(2160,2160,820,1340,110,2380,'bg-1x1.jpg')
bina(3840,2160,800,1560,0,3840,'bg-16x9.jpg')
