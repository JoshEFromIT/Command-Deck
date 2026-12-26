"""Procedural terrain, clouds and dust fields. Build once, ship only textures."""
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
rng=np.random.default_rng(5173)
def noise(n, k=1., a=0., b=0.):
    grid=rng.standard_normal((n,2*n),dtype=np.float32)
    return map_coordinates(grid,[(y+b)*n*k,(x+a)*2*n],mode='grid-wrap',order=3 if n<100 else 1)
def fb(n,levels=7,H=.58,k=1.,a=0.,b=0.):
    return sum(noise(n*2**i,k,a,b)*H**i for i in range(levels))
def norm(v):
    return np.clip(v,0,1)
def write(name,arr):
    Image.fromarray(np.uint8(norm(arr)*255)).save('dist/'+name+'.jpg',quality=95,subsampling=0)
for h in [1024]:
    y,x=np.mgrid[:h,:2*h].astype(np.float32)/h; x=x/2
    land=fb(6,9,.627)
    t=fb(13,8,.7)
    a=fb(5,6,.55)
    b=fb(5,6,.55)
    cloud=fb(11,8,.71,1.5,a*.018,b*.017)
    streaks=fb(16,7,.7,2.,b*.012,a*.048)
    swirls=norm(.28*cloud+.22*streaks+.26-.23*t)
    write('stratus',np.stack([norm(.52+.24*land),norm(.43+.22*t),swirls],axis=-1))
    a=fb(4,5,.58)
    b=fb(5,6,.6)
    mist=fb(7,8,.665,1.1,.045*a,.058*b)
    dust=fb(22,7,.63,2,.018*b,.029*a)
    belt=np.exp(-((y-.44-.135*np.sin(6.283*x*3)-.035*a)*7.5)**2)
    sky=.35*norm(mist*.34+.31)+belt*norm(.65+mist*.22)*1.18
    sky=sky*(.53+.32*norm(dust+.34)+.23*norm(mist*1.92))
    stars=rng.random(x.shape)
    sky=sky*(.7+.45*stars)
    warm=norm(.4+.32*b)
    cool=norm(.42+.24*mist)
    rgb=np.stack([.009+sky*(.076+.21*warm),.021+sky*(.175+.058*cool),.056+sky*(.34-.06*warm+.14*cool)],axis=-1)
    rgb+=((stars>.993)*(rng.random(x.shape)**4)*sky*.69)[:,:,None]
    write('vapor',rgb)

