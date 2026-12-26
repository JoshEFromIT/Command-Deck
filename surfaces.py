"""Interior PBR surfaces, modelled as height fields and baked to tileable maps.

Each surface writes three JPEGs to dist/assets: color (sRGB), nor (OpenGL normals) and
arm (occlusion, roughness, metalness in R, G, B). Needs only numpy and Pillow:

    python3 surfaces.py            # everything
    python3 surfaces.py wall deck  # a selection
"""
import sys
import numpy as np
from PIL import Image

def noise(shape, scale, seed, stretch=(1., 1.), slope=1.6):
    """Tileable fractal noise in 0..1, shaped in the frequency domain."""
    h, w = shape
    fy = np.fft.fftfreq(h)[:, None]*h*stretch[1]
    fx = np.fft.rfftfreq(w)[None]*w*stretch[0]
    f = np.hypot(fx, fy)
    spectrum = np.fft.rfft2(np.random.default_rng(seed).standard_normal(shape))
    spectrum *= np.where(f > 0, 1/(1+(f/scale)**2)**(slope/2), 0)
    v = np.fft.irfft2(spectrum, s=shape)
    v = (v-v.mean())/v.std()
    return np.clip(.5+v*.18, 0, 1)

def blur(a, r):
    """Wrapped Gaussian."""
    h, w = a.shape
    g = np.exp(-2*(np.pi*r)**2*(np.fft.fftfreq(h)[:, None]**2+np.fft.rfftfreq(w)[None]**2))
    return np.fft.irfft2(np.fft.rfft2(a)*g, s=a.shape)

def grid(w, h):
    y, x = np.mgrid[:h, :w].astype(np.float64)
    return (x+.5)/w, 1-(y+.5)/h

def box(x, y, x0, y0, x1, y1, r, aspect=1.):
    """Signed distance to a rounded rectangle in units of tile width; negative inside."""
    y, y0, y1 = y*aspect, y0*aspect, y1*aspect
    qx = np.abs(x-(x0+x1)/2)-(x1-x0)/2+r
    qy = np.abs(y-(y0+y1)/2)-(y1-y0)/2+r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))+np.minimum(np.maximum(qx, qy), 0)-r

def raised(d, bevel):
    """Height profile of a plate whose edge rolls off over `bevel`."""
    t = np.clip(-d/bevel, 0, 1)
    return np.sqrt(np.clip(1-(1-t)**2, 0, 1))

def bake(name, height, color, rough, metal, depth, shade=1.):
    h, w = height.shape
    px = height*depth*w
    dx = (np.roll(px, -1, 1)-np.roll(px, 1, 1))/2
    dy = (np.roll(px, 1, 0)-np.roll(px, -1, 0))/2
    n = np.stack([-dx, -dy, np.ones_like(px)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    # Occlusion: how far a point sits below its neighbourhood, at three radii.
    ao = np.ones_like(px)
    for r, k in ((3, .10), (9, .07), (26, .035)):
        ao *= 1-np.clip((blur(px, r)-px)*k*shade, 0, .75)
    color = np.asarray(color, float)
    color = color*(.55+.45*ao[..., None])
    def save(kind, a, q):
        Image.fromarray(np.uint8(np.clip(a, 0, 1)*255+.5)).save(f'dist/assets/{name}-{kind}.jpg', quality=q, optimize=True)
    save('color', color, 88)
    save('nor', n*.5+.5, 90)
    save('arm', np.stack([ao, np.broadcast_to(rough, px.shape), np.broadcast_to(metal, px.shape)], -1), 85)

def tint(base, *layers):
    out = np.ones((*layers[0][0].shape, 3))*np.array(base)
    for mask, rgb in layers:
        out = out*(1-mask[..., None])+np.array(rgb)*mask[..., None]
    return out

def wall():
    """Moulded composite bulkhead, 3.5 m wide: wainscot with a flush grille, a tall panel of soft cells, a crown."""
    w, h, k = 1024, 1024, 1.22
    x, y = grid(w, h)
    g = .0035
    plates = [box(x, y, g, .006, 1-g, .262, .016, k), box(x, y, g, .275, .5-g, .79, .02, k),
              box(x, y, .5+g, .275, 1-g, .79, .02, k), box(x, y, g, .803, 1-g, .994, .016, k)]
    d = np.minimum.reduce(plates)
    height = raised(d, .009)
    grille = box(x, y, .6, .075, .93, .19, .028, k)
    inside = grille < 0
    slats = .5+.5*np.sin(y*k*2*np.pi*46)
    height = np.where(inside, .28+.42*np.sqrt(slats)*np.clip(-grille/.006, 0, 1), height-.12*np.exp(-(grille/.004)**2))
    # Rows of soft moulded cells give the tall panels some life under raking light.
    cells = np.full((h, w), 9.)
    for left in (.05, .55):
        for i in range(3):
            for j in range(4):
                cx, cy = left+i*.138, .325+j*.107
                cells = np.minimum(cells, box(x, y, cx, cy, cx+.124, cy+.094, .024, k))
    height -= .26*raised(cells, .014)
    peel = noise((h, w), 180, 11, slope=2.2)
    height += (peel-.5)*.012
    smudge = noise((h, w), 7, 12)
    rub = noise((h, w), 40, 13, (1, .18))
    seam = np.clip(d/.003+.4, 0, 1)
    color = tint((.875, .89, .905), (seam*.72, (.16, .19, .23)), (inside*(1-slats)*.8, (.07, .08, .095)))
    # A slate-blue wainscot under white panels.
    lower = np.clip(-plates[0]/.002, 0, 1)*(1-seam)*np.where(inside, slats, 1)
    color = color*(1-lower[..., None])+np.array((.30, .40, .535))*lower[..., None]
    color *= (.972+.03*smudge+.02*rub)[..., None]
    color *= (1-.09*np.clip(1-y/.2, 0, 1)**2*(.5+rub))[..., None]
    bake('wall', height, color, .4+.22*(smudge-.5)+.16*(rub-.5)+seam*.3, .04, .0085)

def ceiling():
    """Acoustic coffer, 3.6 m square: perforated field inside a moulded frame."""
    n = 1024
    x, y = grid(n, n)
    outer, field = box(x, y, .004, .004, .996, .996, .03), box(x, y, .11, .11, .89, .89, .07)
    height = raised(outer, .012)-.5*np.clip(-field/.012, 0, 1)
    cells = 86
    hx, hy = (x*cells) % 1-.5, (y*cells) % 1-.5
    hole = np.clip((.23-np.hypot(hx, hy))/.09, 0, 1)*(field < -.03)
    height -= hole*.34
    slot = np.minimum(np.abs(box(x, y, .055, .055, .945, .945, .05))-.0035, 9)
    height -= .3*np.clip(-slot/.002, 0, 1)
    peel, cloud = noise((n, n), 200, 21, slope=2.2), noise((n, n), 6, 22)
    height += (peel-.5)*.02
    seam = np.clip(outer/.003+.4, 0, 1)
    color = tint((.86, .875, .89), (hole*.7, (.05, .06, .07)), (seam*.85, (.08, .09, .1)))*(.98+.03*cloud)[..., None]
    bake('ceiling', height, color, .62+.1*(cloud-.5), .02, .008)

def deck():
    """Honed composite deck plates, 2 m tile: fine aggregate, hairline seams, foot polish."""
    n = 1024
    x, y = grid(n, n)
    d = np.minimum(box(x, y, .002, .002, .998, .498, .006), box(x, y, .002, .502, .998, .998, .006))
    height = raised(d, .0035)
    rng = np.random.default_rng(31)
    grit = rng.random((n, n))
    fleck = np.clip((blur(rng.standard_normal((n, n)), 1.5)*5.4-1.5), 0, 1)
    dark = np.clip((blur(rng.standard_normal((n, n)), 1.2)*4.4-1.4), 0, 1)
    cloud, wear = noise((n, n), 5, 32), noise((n, n), 26, 33, (.5, 1))
    height += (noise((n, n), 260, 34, slope=1.8)-.5)*.018
    seam = np.clip(d/.0016+.6, 0, 1)
    color = tint((.43, .455, .52), (fleck*.34, (.62, .65, .72)), (dark*.36, (.25, .27, .33)), (seam*.85, (.09, .1, .13)))
    color *= (.93+.1*cloud+.05*grit)[..., None]
    bake('deck', height, color, .3+.26*(wear-.5)+.12*(cloud-.5)+seam*.4, .06, .0045)

def carpet():
    """Loop-pile carpet, .5 m tile."""
    n = 512
    x, y = grid(n, n)
    rows, cols = 48, 56
    jitter = noise((n, n), 60, 41)-.5
    r = y*rows+jitter*.5
    c = x*cols+.5*(np.floor(r) % 2)+jitter*.7
    loop = np.sqrt(np.clip(1-((c % 1-.5)*2)**2, 0, 1))*np.sqrt(np.clip(1-((r % 1-.5)*2)**2, 0, 1))
    fibre = noise((n, n), 220, 42, slope=1.2)
    height = loop*.8+(fibre-.5)*.5
    tone = noise((n, n), 14, 43)
    color = np.ones((n, n, 3))*(.5+.34*loop+.26*(fibre-.5)+.16*(tone-.5))[..., None]
    bake('carpet', height, color, .95, 0., .009)

def door():
    """Sliding door leaf, 1.5 by 2.9 m: a crowned slab with a long pressed recess."""
    w, h, k = 512, 1024, 1.93
    x, y = grid(w, h)
    slab = box(x, y, .006, .003, .994, .997, .05, k)
    inset = box(x, y, .15, .1, .85, .9, .12, k)
    height = raised(slab, .03)-.42*raised(inset, .03)
    bar = box(x, y, .15, .485, .85, .5, .004, k)
    height -= .3*np.clip(-bar/.004, 0, 1)
    brush, cloud = noise((h, w), 200, 51, (.03, 1), 1.2), noise((h, w), 6, 52)
    height += (brush-.5)*.03
    seam = np.clip(slab/.006+.4, 0, 1)
    color = tint((.80, .825, .85), (seam*.9, (.05, .06, .07)), (np.clip(-inset/.01, 0, 1)*.9, (.33, .44, .58)))*(.965+.025*cloud+.05*brush)[..., None]
    bake('door', height, color, .36+.2*(brush-.5)+.14*(cloud-.5), .18, .016)

def brushed():
    """Neutral brushed metal, 1 m tile. Materials supply the hue."""
    n = 512
    lines, cloud = noise((n, n), 240, 61, (.015, 1), 1.), noise((n, n), 5, 62)
    marks = np.clip(noise((n, n), 120, 63, (.05, 1.4), 1.)*3-2.05, 0, 1)
    color = np.ones((n, n, 3))*(.86+.12*(lines-.5)+.1*(cloud-.5)-.1*marks)[..., None]
    bake('brushed', lines*.5-marks*.2, color, .44+.3*(lines-.5)+.24*(cloud-.5)+.12*marks, 1., .0016, .2)

if __name__ == '__main__':
    every = {f.__name__: f for f in (wall, ceiling, deck, carpet, door, brushed)}
    for name in sys.argv[1:] or every:
        every[name]()
