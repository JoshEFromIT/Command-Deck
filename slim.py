"""Slimmer model files, so that the crew is aboard sooner.

The crew's movements (dist/assets/crew/moves-*.glb) hold the turn of every joint for each thirtieth
of a second. Between two turns the game glides from one to the other anyway, so every turn that
lies on that way can go, as long as the joint stays within a small angle of where it was. The rest
is kept in whole numbers of 16 bits. The bodies carry notes of the program they were made with,
which nothing reads. Phones show the pictures on a model at 512 pixels at most, so for them there
are files with pictures of that size in dist/assets/pocket.

Files that are slim already are left alone. Needs numpy and Pillow:

    python3 slim.py && python3 pocket.py
"""
import io, json, pathlib, struct
import numpy as np
from PIL import Image

models = pathlib.Path(__file__).parent/'dist'/'assets'
kinds = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
wide = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def read(path):
    b = path.read_bytes(); n = struct.unpack_from('<I', b, 12)[0]
    j, bin = json.loads(b[20:20+n]), b[28+n:]
    return j, [bin[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']] for v in j['bufferViews']]

def file(j, views):
    """A .glb with these parts, each on a multiple of four bytes."""
    data = b''
    for v, part in zip(j['bufferViews'], views):
        v['byteOffset'], v['byteLength'] = len(data), len(part); data += part+bytes(-len(part) % 4)
    j['buffers'] = [{'byteLength': len(data)}]
    text = json.dumps(j, separators=(',', ':')).encode(); text += b' '*(-len(text) % 4)
    return struct.pack('<III', 0x46546C67, 2, 28+len(text)+len(data))+struct.pack('<II', len(text), 0x4E4F534A)+text+struct.pack('<II', len(data), 0x004E4942)+data

def short(v):
    """Numbers as exact as the 32 bits they end up in, and no notes."""
    if isinstance(v, dict): return {k: short(x) for k, x in v.items() if k != 'extras'}
    if isinstance(v, list): return [short(x) for x in v]
    return float('%.7g' % v) if isinstance(v, float) else v

# ---- Movements.
def glide(a, b, u):
    """The turns on the way from a to b, as the game works them out."""
    d = (a*b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); f = np.arccos(np.clip(abs(d), 0, 1)); s = np.sin(f)
    with np.errstate(all='ignore'): q = np.where(s < 1e-5, a+(b-a)*u, (np.sin((1-u)*f)*a+np.sin(u*f)*b)/s)
    return q/np.linalg.norm(q, axis=-1, keepdims=True)
def apart(a, b, turns):
    if not turns: return np.linalg.norm(a-b, axis=-1)
    return np.degrees(4*np.arcsin(np.clip(np.minimum(np.linalg.norm(a-b, axis=-1), np.linalg.norm(a+b, axis=-1))/2, 0, 1)))
def between(t, v, at, turns):
    i = np.clip(np.searchsorted(t, at, 'right')-1, 0, max(0, len(t)-2)); j = np.minimum(i+1, len(t)-1)
    u = np.clip((at-t[i])/np.maximum(t[j]-t[i], 1e-9), 0, 1)[:, None]
    return glide(v[i], v[j], u) if turns else v[i]+(v[j]-v[i])*u

def slack(name):
    """How far a joint may be off, in degrees: least where much hangs on it."""
    for part, d in (('Finger', 1), ('Eye', 1), ('Jaw', 1), ('Hand', .4), ('Toe', .8), ('Foot', .24), ('Calf', .16), ('Forearm', .2), ('UpperArm', .16), ('Clavicle', .12), ('Head', .24), ('Neck', .16)):
        if part in name: return d
    return .1
def fewer(t, v, turns, room):
    if apart(v, v[:1], turns).max() <= room*.5: return t[:1], v[:1]
    keep, i, n = [0], 0, len(t)
    fits = lambda i, j: j == i+1 or apart(between(t[[i, j]], v[[i, j]], t[i+1:j], turns), v[i+1:j], turns).max() <= room
    while i < n-1:
        step = 1
        while i+step*2 < n and fits(i, i+step*2): step *= 2
        low, high = i+step, min(n-1, i+step*2)
        while low < high:
            m = (low+high+1)//2
            if fits(i, m): low = m
            else: high = m-1
        i = low; keep.append(i)
    return t[keep], v[keep]

def moves(path):
    j, views = read(path)
    if j['asset'].get('generator') == 'slim.py': return
    def array(k):
        a = j['accessors'][k]; return np.frombuffer(views[a['bufferView']], kinds[a['componentType']], a['count']*wide[a['type']], a.get('byteOffset', 0)).reshape(a['count'], -1).astype(np.float64)
    out = dict(short(j), asset={'version': '2.0', 'generator': 'slim.py'}, accessors=[], bufferViews=[{'buffer': 0}], animations=[]); data = b''; same = {}
    def store(a, more):
        nonlocal data
        key = a.tobytes()+str(a.dtype).encode()
        if key not in same:
            same[key] = len(out['accessors']); data += bytes(-len(data) % a.itemsize)
            out['accessors'].append({'bufferView': 0, 'byteOffset': len(data), 'componentType': 5126 if a.dtype == np.float32 else 5122, 'count': len(a), 'type': {1: 'SCALAR', 3: 'VEC3', 4: 'VEC4'}[a.shape[1]], **more}); data += a.tobytes()
        return same[key]
    for clip in j['animations']:
        new = {'name': clip['name'], 'samplers': [], 'channels': []}; joints = {}
        for c in clip['channels']:
            s, turns = clip['samplers'][c['sampler']], c['target']['path'] == 'rotation'; name = j['nodes'][c['target']['node']]['name']
            t, v = array(s['input'])[:, 0], array(s['output']); joints[c['target']['node'], turns] = [(t, v)]
            t, v = fewer(t, v, turns, slack(name) if turns else .06); times = t[:, None].astype(np.float32)
            joints[c['target']['node'], turns].append((t, v))
            new['samplers'].append({'input': store(times, {'min': [float(times.min())], 'max': [float(times.max())]}), 'output': store(np.round(v*32767).astype(np.int16), {'normalized': True}) if turns else store(v.astype(np.float32), {})})
            new['channels'].append({'sampler': len(new['samplers'])-1, 'target': c['target']})
        out['animations'].append(new); print('  %-7s joints off by at most %s' % (clip['name'], reach(j, joints)))
    size = path.stat().st_size; path.write_bytes(file(out, [data])); print('%-10s %5d KB -> %4d KB' % (path.stem, size//1024, path.stat().st_size//1024))

def reach(j, joints):
    """Where feet, hands and head end up, before and after."""
    nodes = j['nodes']; over = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}; end = max(p[0][0][-1] for p in joints.values()); at = np.arange(0, end, 1/30)
    def turn(q):
        x, y, z, w = q.T; return np.stack([1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)], -1).reshape(-1, 3, 3)
    def place(i, which):
        n = nodes[i]; full = lambda k, d: np.tile(np.array(n.get(k, d), float), (len(at), 1))
        q = between(*joints[i, True][which], at, True) if (i, True) in joints else full('rotation', [0, 0, 0, 1]); p = between(*joints[i, False][which], at, False) if (i, False) in joints else full('translation', [0, 0, 0])
        r = turn(q)*full('scale', [1, 1, 1])[:, None, :]
        if i not in over: return r, p
        R, P = place(over[i], which); return R@r, P+(R@p[:, :, None])[:, :, 0]
    names = {n['name']: i for i, n in enumerate(nodes)}
    return ', '.join('%s %.1f mm' % (k, max(np.linalg.norm(place(names[b], 0)[1]-place(names[b], 1)[1], axis=1).max()*10 for b in names if b.endswith(k) and (names[b], True) in joints)) for k in ('Foot', 'Hand', 'Head'))

if __name__ == '__main__':
    for path in sorted(models.glob('crew/moves-*.glb')): moves(path)
    for path in sorted(models.glob('crew/crew-*.glb')):
        j, views = read(path)
        if any('extras' in n for n in j['nodes']):
            size = path.stat().st_size; path.write_bytes(file(short(j), views)); print('%-10s %5d KB -> %4d KB' % (path.stem, size//1024, path.stat().st_size//1024))
