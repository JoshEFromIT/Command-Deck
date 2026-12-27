"""Interior PBR surfaces, modelled as height fields and baked to tileable maps.

Panels are modelled here; their aggregate, brushing, wear, leather, linen and wool come from
CC0 photographs in scans/ (sources in dist/credits.txt). Each surface writes three JPEGs to
dist/assets: color (sRGB), nor (OpenGL normals) and arm (occlusion, roughness, metalness in
R, G, B). Needs only numpy and Pillow:

    python3 surfaces.py            # everything
    python3 surfaces.py wall deck  # a selection
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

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

def scan(name, n, repeat=1):
    """A photographed channel from scans/, tiled and resized: greyscale 0..1."""
    im = Image.open(f'scans/{name}.jpg').convert('L').resize((n//repeat, n//repeat), Image.LANCZOS)
    return np.tile(np.asarray(im, float)/255, (repeat, repeat))

def label(shape, lines, at, size, value=1.):
    """Printed lettering as a mask, for the small service legends that give a panel its scale."""
    im = Image.new('L', shape[::-1])
    draw = ImageDraw.Draw(im)
    for k, text in enumerate(lines):
        draw.text((at[0]*shape[1], (1-at[1])*shape[0]+k*size*1.35), text, fill=int(255*value), font=ImageFont.load_default(size))
    return np.asarray(im, float)/255

def wall():
    """Moulded bulkhead, 3.5 by 4.28 m: fluted wainscot, calm satin panels, one service hatch, a crown."""
    w, h, k = 2048, 2048, 1.22
    x, y = grid(w, h)
    g = .0011
    lower = box(x, y, -.1, .008, 1.1, .262, .001, k)
    plates = [lower, box(x, y, g, .272, .5-g, .848, .007, k), box(x, y, .5+g, .272, 1-g, .848, .007, k),
              box(x, y, -.1, .857, 1.1, .995, .002, k)]
    d = np.minimum.reduce(plates)
    height = raised(d, .0038)
    # Fluting: 21 mm half-round ribs with a tight valley, which is what gives a flat band depth.
    rib = np.abs(np.sin(x*np.pi*166))
    field = np.clip(-(lower+.012)/.003, 0, 1)
    height -= field*(1-np.sqrt(rib))*.62
    # Service hatch with recessed quarter-turn latches.
    hatch = box(x, y, .565, .315, .765, .455, .012, k)
    gap = np.exp(-(hatch/.0011)**2)
    latch = np.minimum.reduce([np.hypot(x-cx, (y-cy)*k)-.0052 for cx in (.578, .752) for cy in (.328, .442)])
    height -= .55*gap+.4*np.clip(-latch/.001, 0, 1)
    # Return-air slots in the crown.
    slot = np.full((h, w), 9.)
    for i in range(3):
        slot = np.minimum(slot, box(x, y, .06, .905+i*.021, .44, .911+i*.021, .0036, k))
    cut = np.clip(-slot/.0014, 0, 1)
    height -= cut*.9
    peel, smudge, rub = noise((h, w), 300, 11, slope=2.2), noise((h, w), 7, 12), scan('plastic-rough', 2048, 2)
    rub = (rub-rub.mean())/rub.std()
    height += (peel-.5)*.006
    seam = np.clip(d/.0012+.35, 0, 1)
    text = label((h, w), ['ENV 4-12', 'ISOLATE BEFORE OPENING'], (.583, .436), 17)+label((h, w), ['14 C'], (.93, .835), 26)
    color = tint((.845, .862, .88), (seam*.62, (.3, .33, .37)), (gap*.45, (.34, .37, .41)), (cut, (.06, .07, .085)),
                 (np.clip(-latch/.001, 0, 1)*.7, (.45, .48, .52)), (text*.62, (.26, .33, .42)))
    base = np.clip(-lower/.001, 0, 1)
    color = color*(1-base[..., None])+np.array((.365, .435, .515))*(base*(1-.34*field*(1-rib)**2))[..., None]
    color *= (.985+.03*(smudge-.5)+.004*rub)[..., None]
    bake('wall', height, color, .43+.12*(smudge-.5)+.025*rub+seam*.2+base*.08, .03, .0062, .8)

def ceiling():
    """Acoustic tray, 3.6 m square: four micro-perforated tiles inside a satin frame."""
    n = 2048
    x, y = grid(n, n)
    outer = box(x, y, .0012, .0012, .9988, .9988, .006)
    tiles = np.minimum.reduce([box(x, y, a, b, a+.385, b+.385, .008) for a in (.1, .515) for b in (.1, .515)])
    height = raised(outer, .004)-.35*np.clip(tiles/.0016+.6, 0, 1)*(np.abs(tiles) < .003)
    cells = 220
    hole = np.clip((.2-np.hypot((x*cells) % 1-.5, (y*cells) % 1-.5))/.1, 0, 1)*(tiles < -.012)
    height -= hole*.12
    cloud = noise((n, n), 6, 22)
    seam = np.clip(outer/.0012+.4, 0, 1)
    gap = np.exp(-(tiles/.0013)**2)
    color = tint((.83, .845, .86), (hole*.34, (.3, .32, .35)), (seam*.6, (.3, .32, .35)), (gap*.5, (.36, .38, .41)))*(.99+.02*(cloud-.5))[..., None]
    bake('ceiling', height, color, .66+.06*(cloud-.5), .02, .005, .6)

def deck():
    """Honed composite deck, 2 m tile: scanned aggregate, hairline joints, foot polish."""
    n = 2048
    x, y = grid(n, n)
    d = np.minimum(box(x, y, .0007, .0007, .9993, .4993, .003), box(x, y, .0007, .5007, .9993, .9993, .003))
    stone, wear = scan('terrazzo-color', n, 2), scan('plastic-rough', n, 2)
    stone, wear = (stone-stone.mean())/stone.std(), (wear-wear.mean())/wear.std()
    cloud = noise((n, n), 5, 32)
    seam = np.clip(d/.0007+.5, 0, 1)
    height = raised(d, .0016)+(noise((n, n), 300, 34, slope=1.8)-.5)*.004
    color = tint((.47, .497, .535), (seam*.6, (.2, .22, .25)))
    color *= (1+.028*np.clip(stone, -2.5, 2.5)+.05*(cloud-.5))[..., None]
    bake('deck', height, color, .27+.12*(cloud-.5)+.03*wear+seam*.3, .03, .003, .6)

def grip():
    """Engineering deck, 1.5 m tile: graphite composite with a low raised tread and bolted edges."""
    n = 1024
    x, y = grid(n, n)
    d = box(x, y, .0014, .0014, .9986, .9986, .006)
    c = 36
    u, v = x*c, y*c
    odd = (np.floor(u)+np.floor(v)) % 2
    a, b = (u % 1-.5), (v % 1-.5)
    a, b = np.where(odd > 0, a, b), np.where(odd > 0, b, a)
    tread = np.clip((1-np.hypot(a/.4, b/.13))*2.4, 0, 1)*(d < -.03)
    bolt = np.minimum.reduce([np.hypot(x-i, y-j) for i in (.016, .5, .984) for j in (.016, .984)])
    height = raised(d, .003)+tread*.36-.4*np.exp(-((bolt-.0062)/.0011)**2)
    wear, cloud = scan('metal-rough', n), noise((n, n), 5, 82)
    wear = (wear-wear.mean())/wear.std()
    seam = np.clip(d/.0014+.5, 0, 1)
    color = tint((.27, .3, .34), (tread*.5, (.42, .455, .5)), (seam*.8, (.07, .08, .1)))*(1+.1*(cloud-.5)+.012*wear)[..., None]
    bake('grip', height, color, .5-.13*tread+.14*(cloud-.5)+.02*wear, .35, .006)

def door():
    """Sliding door leaf, 1.58 by 3.18 m: satin alloy with a pressed recess and a printed deck stripe."""
    w, h, k = 1024, 2048, 2.01
    x, y = grid(w, h)
    slab = box(x, y, .003, .0015, .997, .9985, .012, k)
    inset = box(x, y, .12, .07, .88, .93, .05, k)
    height = raised(slab, .008)-.5*raised(inset, .012)
    joint = np.minimum(np.abs(box(x, y, .12, .33, .88, .335, .001, k)), np.abs(box(x, y, .12, .665, .88, .67, .001, k)))*(inset < 0)+9*(inset >= 0)
    height -= .22*np.exp(-(joint/.002)**2)
    metal, cloud = scan('metal-color', 1024), noise((h, w), 6, 52)
    brush = np.vstack([metal, metal])
    brush = ((brush-brush.mean())/brush.std())
    seam = np.clip(slab/.003+.4, 0, 1)
    face = np.clip(-inset/.004, 0, 1)
    band = np.clip(-box(x, y, .12, .335, .88, .665, .001, k)/.001, 0, 1)
    color = tint((.70, .73, .765), (face*.9, (.615, .665, .725)), (band*.92, (.40, .485, .59)), (seam*.7, (.2, .22, .25)))
    color *= (1+.016*np.clip(brush, -3, 3)+.03*(cloud-.5))[..., None]
    bake('door', height, color, .4+.03*np.clip(brush, -3, 3)+.1*(cloud-.5), .55, .012)

def brushed():
    """Brushed metal, 1 m tile, from a scan. Materials supply the hue."""
    n = 1024
    color, rough = scan('metal-color', n), scan('metal-rough', n)
    color, rough = (color-color.mean())/color.std(), (rough-rough.mean())/rough.std()
    bake('brushed', color*.04, np.ones((n, n, 3))*(.9+.02*np.clip(color, -3, 3))[..., None], .5+.035*np.clip(rough, -3, 3), 1., .0016, .2)

def satin():
    """Moulded composite trim, 1 m tile: only roughness varies, from wiping and handling."""
    n = 512
    rough, peel = scan('plastic-rough', n), noise((n, n), 200, 91, slope=2.2)
    rough = (rough-rough.mean())/rough.std()
    bake('satin', (peel-.5)*.05, np.ones((n, n, 3))*.97, .5+.05*np.clip(rough, -3, 3), 0., .002, .1)

def cloth(name, scale, rough):
    """Neutral version of a scanned cloth, so materials can dye it without muddying the weave."""
    color = np.asarray(Image.open(f'scans/{name}-color.jpg').convert('L'), float)/255
    color = np.clip(.86+scale*(color/color.mean()-1), 0, 1)
    arm = np.asarray(Image.open(f'scans/{name}-arm.jpg'), float)/255
    g = arm[..., 1]
    g = np.clip(rough+(g-g.mean()), .05, 1)
    for kind, a, q in (('color', np.repeat(color[..., None], 3, -1), 90), ('arm', np.stack([np.clip(arm[..., 0], .4, 1), g, 0*g], -1), 88)):
        Image.fromarray(np.uint8(a*255+.5)).save(f'dist/assets/{name}-{kind}.jpg', quality=q, optimize=True)
    Image.open(f'scans/{name}-nor.jpg').save(f'dist/assets/{name}-nor.jpg', quality=90, optimize=True)

def wool(): cloth('wool', .5, .93)
def leather(): cloth('leather', .55, .52)
def linen(): cloth('linen', .8, .85)

def planks():
    """Oak floor, 2.4 m tile: twelve boards of 20 cm, oiled and a little uneven, grain from a scan of veneer."""
    n, rows = 1024, 12
    x, y = grid(n, n)
    grain = np.asarray(Image.open('dist/assets/walnut_veneer-Diffuse.jpg').convert('L').rotate(90), float)
    grain = (grain-grain.mean())/grain.std()
    rng, row = np.random.default_rng(61), np.minimum((y*rows).astype(int), rows-1)
    fibre = noise((n, n), 500, 62, stretch=(34., 1.), slope=.9)
    tone, streak, joint = np.zeros((n, n)), np.zeros((n, n)), np.full((n, n), 9.)
    for r in range(rows):
        here, start = row == r, rng.random()
        long = np.abs((x-start+.5) % 1-.5)
        joint = np.where(here, np.minimum(long, np.minimum(y*rows % 1, 1-y*rows % 1)/rows), joint)
        half = (x-start) % 1 < .52
        joint = np.where(here, np.minimum(joint, np.abs((x-start-.52+.5) % 1-.5)), joint)
        for part in (half, ~half):
            on = here & part
            dx, dy, flip = rng.integers(512), rng.integers(512), rng.choice([-1, 1])
            j, i = np.nonzero(on)
            streak[on] = grain[(j*2*flip+dy) % 512, (i//2+dx) % 512]
            tone[on] = rng.normal()
    seam = np.clip(1.3-joint/.0008, 0, 1)
    pore = np.clip((.38-fibre)*5, 0, 1)
    color = tint((.655, .545, .425), (np.clip(.5+.3*streak, 0, 1), (.735, .63, .505)), (pore*.24, (.46, .36, .26)))
    color *= (1+.045*np.clip(tone, -2, 2)+.03*(noise((n, n), 4, 63)-.5))[..., None]
    color[..., 2] *= 1-.012*np.clip(tone, -2, 2)
    color = color*(1-seam[..., None]*.72)
    height = np.clip(joint/.0016, 0, 1)**.5-.06*pore+.03*streak+.02*tone
    bake('planks', height, color, .5+.05*streak*.5+.12*pore+.06*(noise((n, n), 6, 64)-.5)+.2*seam, 0., .0016, .6)

if __name__ == '__main__':
    every = {f.__name__: f for f in (wall, ceiling, deck, grip, door, brushed, satin, wool, leather, linen, planks)}
    for name in sys.argv[1:] or every:
        every[name]()
