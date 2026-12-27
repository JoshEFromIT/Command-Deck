"""The pocket edition of pictures and models, for phones and tablets.

A phone has fewer pixels to show a surface on and less memory to keep it in, so there every
surface is at most 1024 pixels wide (a sky 2048). These files are made that size beforehand, so
that a phone does not fetch four times what it uses. Of JPEG and WebP the smaller one is kept, at
the lowest quality that still looks the same: structural similarity (SSIM) compares the pattern of
light and dark in small windows, which is what an eye does, in the channel that suffers most.
The pictures on a model are at most 512 pixels wide there; its shape stays as it is.
Writes dist/assets/pocket and dist/pocket.js, the list of what is there with the mean colour of every
picture. Needs numpy and Pillow:

    python3 pocket.py
"""
import io, pathlib, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
sys.dont_write_bytecode = True
import slim

dist = pathlib.Path(__file__).parent/'dist'
out = dist/'assets'/'pocket'
skies = {'starmap', 'globe', 'clouds', 'vapor'}
# Pictures the game no longer uses.
left = {'stratus', 'denim_fabric-Diffuse', 'denim_fabric-arm', 'denim_fabric-nor_gl', 'metal_plate_02-Diffuse', 'metal_plate_02-arm', 'metal_plate_02-nor_gl', 'satin-nor', 'satin-color'}

def means(a, n=8):
    """The mean over every n by n window, each half over the next."""
    s = np.pad(a.cumsum(0).cumsum(1), ((1, 0), (1, 0), (0, 0)))
    y, x = np.arange(0, a.shape[0]-n+1, n//2), np.arange(0, a.shape[1]-n+1, n//2)
    at = lambda i, j: s[i][:, j]
    return (at(y+n, x+n)-at(y, x+n)-at(y+n, x)+at(y, x))/n**2

def likeness(a, b):
    # The usual second constant (58.5) forgives any change to a faint pattern. On polished metal
    # under a lamp a faint pattern shows, so it is as small as the first here.
    a, b = np.asarray(a, np.float64), np.asarray(b, np.float64)
    ma, mb = means(a), means(b)
    va, vb, both = means(a*a)-ma*ma, means(b*b)-mb*mb, means(a*b)-ma*mb
    s = (2*ma*mb+6.5)*(2*both+6.5)/((ma*ma+mb*mb+6.5)*(va+vb+6.5))
    return float(s.mean((0, 1)).min())

def smallest(im, enough, relief, kinds=('jpg', 'webp')):
    """The fewest bytes that look the same, and the kind of file they are."""
    best = None
    for kind in kinds:
        def file(q, care=4):
            f = io.BytesIO()
            if kind == 'jpg': im.save(f, 'JPEG', quality=q, optimize=True, progressive=True, subsampling=0 if relief else 2)
            else: im.save(f, 'WEBP', quality=q, method=care)
            return f.getvalue()
        low, high = 30, 94
        while high-low > 3:
            q = (low+high)//2
            if likeness(im, Image.open(io.BytesIO(file(q))).convert('RGB')) >= enough: high = q
            else: low = q
        data = file(high, 6)
        # A plain surface fits in very little, and a little more keeps it free of blocks.
        if high < 88 and len(data) < 60000: high = 88; data = file(high, 6)
        if best is None or len(data) < len(best[1]): best = kind, data, high
    return best

def tone(im, data):
    """The mean colour as light sees it. It stands in for the picture until that is there."""
    v = np.asarray(im, np.float64)/255
    if data: return ''.join('%02x' % round(x*255) for x in v.mean((0, 1)))
    v = np.where(v < .04045, v/12.92, ((v+.055)/1.055)**2.4).mean((0, 1))
    v = np.where(v < .0031308, v*12.92, 1.055*v**(1/2.4)-.055)
    return ''.join('%02x' % round(x*255) for x in v)

def pack(f):
    im = Image.open(f).convert('RGB')
    mean = tone(im, any(k in f.stem for k in ('-nor', '-arm', '-rough')))
    most, full = 2048 if f.stem in skies else 1024, max(im.size)
    while max(im.size) > most: im = im.resize((im.width//2, im.height//2), Image.BOX)
    relief = '-nor' in f.stem
    kind, data, q = smallest(im, .95 if f.stem in skies else .93 if relief else .91, relief)
    size = f.stat().st_size
    # Worth a second file only when it saves something.
    if len(data) > size*.8 or size-len(data) < 12000: return f.stem, None, size, size, '', mean
    (out/(f.stem+'.'+kind)).write_bytes(data)
    return f.stem, kind, size, len(data), f'{f.stem:24} {full:5} {size//1024:5} KB  ->  {max(im.size):5} {len(data)//1024:5} KB {kind} {q}', mean

def model(f):
    j, views = slim.read(f); said = []
    for picture in j.get('images', []):
        im = Image.open(io.BytesIO(views[picture['bufferView']])); full = max(im.size)
        if full <= 512 or im.mode != 'RGB' or picture['mimeType'] != 'image/webp': continue
        while max(im.size) > 512: im = im.resize((im.width//2, im.height//2), Image.BOX)
        relief = any(t.get('normalTexture', {}).get('index') is not None and j['images'].index(picture) == j['textures'][t['normalTexture']['index']]['extensions']['EXT_texture_webp']['source'] for t in j['materials'])
        _, data, q = smallest(im, .93 if relief else .91, relief, ('webp',))
        said.append(f'{full}: {len(views[picture["bufferView"]])//1024} -> {len(data)//1024} KB'); views[picture['bufferView']] = data
    data, size = slim.file(j, views), f.stat().st_size
    if len(data) > size*.92: return f.stem, None, size, size, ''
    (out/f.name).write_bytes(data)
    return f.stem, 'glb', size, len(data), f'{f.stem:24}       {size//1024:5} KB  ->        {len(data)//1024:5} KB, pictures '+', '.join(said)

def main():
    out.mkdir(exist_ok=True)
    for f in out.iterdir(): f.unlink()
    files = [f for f in sorted([*dist.glob('*.jpg'), *(dist/'assets').glob('*.jpg')], key=lambda f: -f.stat().st_size) if f.stem not in left]
    with Pool() as p: done, shapes = p.map(pack, files, 1), p.map(model, sorted((dist/'assets').rglob('*.glb')), 1)
    for these in (done, shapes):
        for d in these: print(d[4] or f'{d[0]:24} stays as it is, {d[2]//1024} KB')
        print(f'together {sum(d[2] for d in these)//1024} KB -> {sum(d[3] for d in these)//1024} KB\n')
    names = {k: ' '.join(sorted(d[0] for d in done+shapes if d[1] == k)) for k in ('jpg', 'webp', 'glb')}
    (dist/'pocket.js').write_text('// What has a smaller file for phones, in assets/pocket. Written by pocket.py.\n'
        'export const pocket={'+','.join(f"{k}:'{v}'" for k, v in names.items())+'}\n'
        '// The mean colour of every picture. It stands in until the picture is there.\n'
        'export const tones={'+','.join(f"'{d[0]}':'{d[5]}'" for d in sorted(done))+'}\n')

if __name__ == '__main__': main()
