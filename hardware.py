"""The helm's hardware as pictures: the thrust lever, its housing, keys, the stick, frames and the hinge.

Everything is modelled here in centimetres, in metal, rubber and glass, and path-traced with Blender's
Cycles, so that the light on it is right. All parts stand under the same lamps and are seen from the
same chair, so they belong together on the page. The lamps are far away: a part looks the same wherever
it is put, and the middle of a frame or a key may be stretched without a seam (CSS border-image).

The lever is a film strip: one picture for every five percent of thrust and four more for the way into
the hyperdrive gate, five to a row. dist/lever.js knows the same angles and picks the picture.

Blender comes as a Python module, for Python 3.13:

    python3.13 -m venv blender && blender/bin/pip install bpy==5.3.1 pillow
    blender/bin/python hardware.py                  # everything, into dist/helm
    blender/bin/python hardware.py key bezel        # a selection; --draft for a quick look
"""
import json, math, os, pathlib, subprocess, sys, tempfile
import bpy, bmesh
from mathutils import Matrix, Vector
from PIL import Image
sin, cos, asin, pi, radians = math.sin, math.cos, math.asin, math.pi, math.radians

OUT = pathlib.Path(__file__).parent/'dist'/'helm'
DRAFT = '--draft' in sys.argv
DENSITY = 50                            # pixels to a centimetre
TILT = radians(28)                      # the captain looks down at the console, a little from behind
FAR = 12                                # how far off the lamps stand
# The lever turns about a pivot under the housing: how far the face lies from it, and the grip.
FACE, GRIP, LOW, HIGH = 10.0, 13.9, radians(-30), radians(26)
WIDE, LEG = 5.8, 2.12                   # the housing, and how far the legs of the lever stand off its middle
OVER = radians(37)                      # as far as it goes over, in the hyperdrive gate
FRAMES, ROW = 25, 5

# ---- Where the grip is seen, and the angle that puts it there
def seen(theta): return GRIP*sin(theta+TILT)-FACE*sin(TILT)
THROW = seen(HIGH)-seen(LOW)
def angle(frame):
    if frame > 20: return HIGH+(OVER-HIGH)*(frame-20)/4
    return asin((seen(LOW)+THROW*frame/20+FACE*sin(TILT))/GRIP)-TILT

# ---- The workshop
def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; c = s.cycles
    s.render.engine = 'CYCLES'; c.device = 'CPU'; c.samples = 24 if DRAFT else 128
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 8
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    world = s.world = bpy.data.worlds.new('room'); world.use_nodes = True
    air = world.node_tree.nodes['Background']; air.inputs[0].default_value = (.55, .68, .9, 1); air.inputs[1].default_value = .05
    # One wide panel in the ceiling ahead, a narrow strip along each side, and a low fill from behind the chair. The panel
    # is so far forward that a level face does not mirror it, only edges and round things do: that is what makes metal dark and crisp.
    for at, size, power, colour in (((0, 47, 40), (90, 17), 62000, (.90, .96, 1)), ((-44, 6, 26), (5, 120), 23000, (.80, .91, 1)),
                                    ((48, 6, 22), (4, 120), 15000, (.86, .94, 1)), ((0, -60, 34), (120, 20), 17000, (.75, .87, 1))):
        lamp = bpy.data.lights.new('lamp', 'AREA'); lamp.shape = 'RECTANGLE'; lamp.size, lamp.size_y = size[0]*FAR, size[1]*FAR
        lamp.energy = power*FAR*FAR; lamp.color = colour
        o = put('lamp', lamp); o.location = Vector(at)*FAR; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def put(name, data):
    o = bpy.data.objects.new(name, data); bpy.context.collection.objects.link(o); return o
def shader(base, metallic=1., rough=.3, brush=None, bump=0., spec=.5, glow=None):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if glow: b.inputs['Emission Color'].default_value = (*glow[0], 1); b.inputs['Emission Strength'].default_value = glow[1]
    if brush:
        # Brushed metal: noise drawn out along the strokes makes the surface duller here and brighter there.
        at, pull, noise, reach = (t.nodes.new('ShaderNode'+k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'MapRange'))
        pull.inputs['Scale'].default_value = brush; noise.inputs['Scale'].default_value = 1; noise.inputs['Detail'].default_value = 4; noise.inputs['Roughness'].default_value = .7
        for k, v in (('From Min', .3), ('From Max', .7), ('To Min', rough*.72), ('To Max', rough*1.34)): reach.inputs[k].default_value = v
        t.links.new(at.outputs['Object'], pull.inputs['Vector']); t.links.new(pull.outputs['Vector'], noise.inputs['Vector'])
        t.links.new(noise.outputs['Fac'], reach.inputs['Value']); t.links.new(reach.outputs['Result'], b.inputs['Roughness'])
        if bump:
            dent = t.nodes.new('ShaderNodeBump'); dent.inputs['Strength'].default_value = bump; dent.inputs['Distance'].default_value = .004
            t.links.new(noise.outputs['Fac'], dent.inputs['Height']); t.links.new(dent.outputs['Normal'], b.inputs['Normal'])
    return m
def stock():
    return dict(steel=shader((.74, .765, .80), rough=.24, brush=(3, 90, 90), bump=.25), polished=shader((.80, .82, .85), rough=.13),
                gun=shader((.052, .059, .069), rough=.36, brush=(90, 1.6, 90), bump=.18), dark=shader((.017, .020, .025), rough=.40),
                satin=shader((.030, .035, .043), metallic=.85, rough=.46), rubber=shader((.013, .0145, .017), metallic=0, rough=.52, spec=.45),
                void=shader((.0035, .0045, .006), metallic=0, rough=.8, spec=.1), glass=shader((.006, .010, .016), metallic=0, rough=.5, spec=.12),
                amber=shader((.52, .165, .006), metallic=0, rough=.7, spec=.12), paint=shader((.006, .0065, .0075), metallic=0, rough=.7, spec=.15))

# ---- Shapes
def mesh(name, verts, faces, material, bevel=0, seg=3):
    data = bpy.data.meshes.new(name); data.from_pydata(verts, [], faces)
    b = bmesh.new(); b.from_mesh(data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(data); b.free()
    if material: data.materials.append(material)
    data.polygons.foreach_set('use_smooth', [True]*len(data.polygons)); data.set_sharp_from_angle(angle=radians(40))
    o = put(name, data)
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = radians(28)
        o.modifiers.new('flat', 'WEIGHTED_NORMAL').keep_sharp = True             # the faces stay flat between their broken edges
    return o
def rounded(w, h, r, cx=0, cy=0, n=10):
    corners = ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3))
    return [(cx+x*(w/2-r)+r*cos(pi/2*(q+i/n)), cy+y*(h/2-r)+r*sin(pi/2*(q+i/n))) for x, y, q in corners for i in range(n+1)]
def slab(name, outline, low, high, material, bevel=0, seg=3):
    """An outline in the plane of the console, drawn up from `low` to `high`."""
    n = len(outline)
    return mesh(name, [(x, y, low) for x, y in outline]+[(x, y, high) for x, y in outline],
                [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], material, bevel, seg)
def lathe(name, profile, material, squash=1., n=96, upright=False, open_=False):
    """Turned from (place on the axis, radius) pairs, about the x axis, or standing on the console. `open_` leaves a hole in the middle."""
    ring = lambda a, r, t: (r*cos(t), r*sin(t), a) if upright else (a, r*cos(t), r*sin(t)*squash)
    v = [ring(a, r, 2*pi*i/n) for a, r in profile for i in range(n)]
    f = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(len(profile)-1) for i in range(n)]
    k = (len(profile)-1)*n
    return mesh(name, v, f+([(k+i, k+(i+1) % n, (i+1) % n, i) for i in range(n)] if open_ else [tuple(range(n)), tuple(range(k, k+n))]), material)
def sweep(name, path, wide, deep, r, material):
    """A bar with rounded edges bent along a path that stands upright across the console."""
    section = rounded(wide, deep, r, n=6); k = len(section); v = []
    for i, (x, z) in enumerate(path):
        a, b = path[max(0, i-1)], path[min(len(path)-1, i+1)]; d = Vector((b[0]-a[0], b[1]-a[1])).normalized()
        v += [(x-d.y*u, w, z+d.x*u) for u, w in section]
    f = [(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(len(path)-1) for j in range(k)]
    return mesh(name, v, f+[tuple(range(k)), tuple(range((len(path)-1)*k, len(path)*k))], material)
def cut(o, tool):
    m = o.modifiers.new('cut', 'BOOLEAN'); m.object = tool; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    o.modifiers.move(len(o.modifiers)-1, len([k for k in o.modifiers if k.type == 'BOOLEAN'])-1)      # cut first, then break the edges
    tool.hide_render = tool.hide_viewport = True

# ---- Taking the picture: a window of the console, measured as it is seen from the chair
def shoot(low, high, half, file=None):
    s = bpy.context.scene; lens = bpy.data.cameras.new('eye'); eye = put('eye', lens); wide, tall = 2*half, high-low
    lens.type = 'ORTHO'; lens.sensor_fit = 'HORIZONTAL' if wide >= tall else 'VERTICAL'; lens.ortho_scale = max(wide, tall); lens.clip_end = 400
    eye.location = Vector((0, cos(TILT), sin(TILT)))*((low+high)/2)+Vector((0, -sin(TILT), cos(TILT)))*100; eye.rotation_euler = (TILT, 0, 0); s.camera = eye
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = round(wide*DENSITY), round(tall*DENSITY), 100
    file = file or os.path.join(tempfile.mkdtemp(), 'shot.png'); s.render.filepath = file
    keep, null = os.dup(1), os.open(os.devnull, os.O_WRONLY); os.dup2(null, 1)                    # Blender talks a great deal
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(keep, 1); os.close(keep); os.close(null)
    return Image.open(file).convert('RGBA')
def save(image, name, quality=86, alpha=90):
    OUT.mkdir(exist_ok=True); file = OUT/(name+'.webp'); image.save(file, 'WEBP', quality=quality, alpha_quality=alpha, method=6)
    print(f'{name:10} {image.width} x {image.height}  {file.stat().st_size/1000:.1f} kB', flush=True)
def faded(image, gone):
    """Lets a shadow end inside the picture. `gone(x, y)` says how much of it has faded at a place, given in centimetres from the middle."""
    import numpy as np
    a = np.asarray(image.convert('RGBA')).astype(float); h, w = a.shape[:2]; y, x = np.mgrid[:h, :w]
    k = np.clip(gone((x-w/2)/DENSITY, (y-h/2)/DENSITY), 0, 1); a[..., 3] *= 1-k*k*(3-2*k)
    return Image.fromarray(a.round().astype('uint8'), 'RGBA')
flat = lambda v: v/cos(TILT)            # how long a stretch of the console must be to be seen as long as v

# ---- The parts
def yoke(M):
    """The lever, upright, with the middle of its grip at the origin and the pivot below."""
    root = put('lever', None); bend = .98
    side = [(LEG-bend+bend*cos(pi/2*i/14), -bend+bend*sin(pi/2*i/14)) for i in range(15)]
    path = [(LEG, -12.6), (LEG, -3), (LEG, -1.6)]+side+[(-x, z) for x, z in side[::-1]]+[(-LEG, -1.6), (-LEG, -3), (-LEG, -12.6)]
    parts = [sweep('yoke', path, .72, 1.0, .22, M['steel'])]
    # The sleeve the hand closes round, with shallow rings, between two collars.
    rings = [(-1.24, .60), (-1.24, .80)]
    for i in range(11): x = -1.12+.224*i; rings += [(x-.098, .80), (x-.07, .845), (x+.07, .845), (x+.098, .80)]
    parts.append(lathe('sleeve', rings+[(1.24, .80), (1.24, .60)], M['rubber'], squash=.94))
    for q in (-1, 1):
        parts.append(lathe('collar', [(q*x, r) for x, r in ((1.24, .60), (1.24, .84), (1.28, .885), (1.35, .885), (1.375, .85), (1.405, .85), (1.43, .885), (1.50, .885), (1.56, .82), (1.60, .60))], M['polished'], squash=.96))
    # The bed for the light along the top. The page puts the light itself there, in the colour of the moment.
    parts += [slab('bed', rounded(2.24, .36, .18), .66, .85, M['gun'], bevel=.025), slab('light', rounded(1.98, .15, .075), .80, .856, M['glass'])]
    for o in parts: o.parent = root; o.matrix_parent_inverse = Matrix()
    return root
def turn(root, theta): root.matrix_world = Matrix.Translation((0, 0, -FACE)) @ Matrix.Rotation(-theta, 4, 'X') @ Matrix.Translation((0, 0, GRIP))
def housing(M, top, low, plain=False):
    """From `top` down to `low`, both as they are seen. The gate is at the upper end, a small window at the lower."""
    y1, y0 = flat(top), flat(low); sill = y0 if plain else flat(low+2.2); m, h, mid, run = (y0+y1)/2, y1-y0, (sill+y1)/2, y1-sill
    frame = slab('frame', rounded(WIDE, h, .8, cy=m), -1.8, .16, M['gun'], bevel=.13, seg=5)
    cut(frame, slab('hollow', rounded(WIDE-.46, run-.46, .58, cy=mid), -.5, 2, None))
    bed = slab('bed', rounded(WIDE-.5, run-.5, .56, cy=mid), -1.0, -.34, M['gun'], bevel=.03)
    for q in (-1, 1):
        slot = slab('slot', rounded(.92, run-1.5, .42, cx=q*LEG, cy=mid), -5, 2, None); cut(bed, slot); cut(frame, slot)
        slab('under', rounded(1.2, run+.9, .42, cx=q*LEG, cy=mid+.45), -3.1, -3, M['void'])
    track = slab('track', rounded(2.94, run-1.1, .3, cy=mid), -.5, -.10, M['dark'], bevel=.07)
    cut(track, slab('groove', rounded(.62, run-2.0, .3, cy=mid), -.26, 2, None))
    slab('strip', rounded(.54, run-2.1, .26, cy=mid), -.5, -.18, M['glass'], bevel=.03)
    if plain: return
    # The stop below the gate: a ridge across the track, striped like everything on a ship that wants a second thought.
    y = flat(top-2.85); slab('ridge', rounded(2.9, .42, .08, cy=y), -.2, .05, M['paint'], bevel=.05)
    for i in range(-4, 5):
        x = i*.32; stripe = [(x-.13, y-.18), (x+.03, y-.18), (x+.17, y+.18), (x+.01, y+.18)]
        if abs(x)+.18 < 1.45: slab('stripe', stripe, 0, .058, M['amber'])
    # The window for the number.
    y = flat(low+1.18); cut(frame, slab('window', rounded(4.5, 1.42, .3, cy=y), -.1, 2, None)); slab('pane', rounded(4.7, 1.62, .3, cy=y), -.4, -.06, M['glass'])
    for q in (-1, 1):
        head = lathe('screw', [(.13, .02), (.13, .13), (.17, .15), (.20, .15), (.215, .13)], M['steel'], upright=True, n=40); head.location = (q*(WIDE/2-.36), flat(low+.4), 0)
        slab('drive', rounded(.17, .045, .01, cx=q*(WIDE/2-.36), cy=flat(low+.4)), .1, .218, M['void'])
def catcher():
    """Everything there so far only receives shadows, and hides what is behind it."""
    for o in bpy.context.collection.objects:
        if o.type == 'MESH': o.is_shadow_catcher = True

def quadrant():
    clean(); housing(stock(), 0, -13); save(shoot(-13.35, .12, WIDE/2+.12), 'quadrant')
# The strip has room for the shadow below the grip and, at full thrust, for the legs.
ABOVE, BELOW, HALF = 1.3, 6.2, 3.0
def film(frames, folder):
    clean(); M = stock(); housing(M, 24, -24, plain=True); catcher(); root = yoke(M)
    for i in frames:
        turn(root, angle(i)); v = seen(angle(i))
        shoot(v-BELOW, v+ABOVE, HALF, os.path.join(folder, f'{i}.png'))
def lever():
    """Four processes at once: most of the time goes into getting each picture ready, which uses one core."""
    with tempfile.TemporaryDirectory() as folder:
        jobs = [subprocess.Popen([sys.executable, __file__, '--film', folder, *map(str, range(k, FRAMES, 4)), *(['--draft'] if DRAFT else [])], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for k in range(4)]
        if any(j.wait() for j in jobs): sys.exit('A picture of the lever failed')
        # The shadow runs on down the housing, past the end of the picture, so it is let go before it gets there.
        pics = [faded(Image.open(f'{folder}/{i}.png'), lambda x, y: (y-1.95)/1.75) for i in range(FRAMES)]
    w, h = pics[0].size; strip = Image.new('RGBA', (w*ROW, h*math.ceil(FRAMES/ROW)))
    for i, p in enumerate(pics): strip.paste(p, (i % ROW*w, i//ROW*h))
    # A shadow is black and soft: neither its colour nor its grain is worth storing.
    strip.paste((0, 0, 0, 0), mask=strip.getchannel('A').point(lambda a: 255 if a < 6 else 0)); save(strip, 'lever', 82, 45)

# ---- The rest of the console. Frames are cut in nine by the page: corners stay, sides and middle stretch.
def key(name='key', stands=.24):
    """One push button in its opening, up or held down."""
    clean(); M = stock(); w, h = 3.4, 2.7
    rim = slab('rim', rounded(w+.46, flat(h+.46), .62), -.3, .07, M['gun'], bevel=.05); cut(rim, slab('opening', rounded(w+.16, flat(h+.16), .5), -.12, 2, None))
    slab('floor', rounded(w+.3, flat(h+.3), .5), -.2, -.11, M['void'])
    slab('cap', rounded(w, flat(h), .43), -.4, stands, M['satin'], bevel=.14, seg=5)
    save(shoot(-(h/2+.36), h/2+.36, w/2+.3), name)
def bezel():
    """The frame of a display. What it shows lies behind the glass; the shadow of the frame falls on it."""
    clean(); M = stock(); w, h = 7, 5
    frame = slab('frame', rounded(w, flat(h), .7), -.5, .26, M['gun'], bevel=.09, seg=4); cut(frame, slab('hole', rounded(w-.84, flat(h-.84), .34), -2, 2, None))
    inner = slab('inner', rounded(w-.5, flat(h-.5), .5), -.6, .06, M['steel'], bevel=.05); cut(inner, slab('hole', rounded(w-1.0, flat(h-1.0), .28), -2, 2, None))
    glass = slab('glass', rounded(w-.4, flat(h-.4), .3), -.3, -.12, M['void']); glass.is_shadow_catcher = True
    save(shoot(-(h/2+.2), h/2+.16, w/2+.12), 'bezel')
def dish():
    """Where the stick stands. Drawn out along the console, so that it is round as it is seen."""
    clean(); M = stock()
    parts = [lathe('ring', [(-.1, 4.0), (.08, 4.0), (.19, 3.90), (.19, 3.74), (.10, 3.62), (-.1, 3.60)], M['gun'], upright=True, n=180, open_=True),
             lathe('bowl', [(-2.1, .1), (-2.1, 3.62), (-.02, 3.62), (-.05, 3.4), (-.22, 2.9), (-.50, 2.3), (-.78, 1.75), (-.95, 1.35), (-1.0, 1.22), (-2, 1.22), (-2, .1)], M['dark'], upright=True, n=180),
             lathe('boot', [(-1.4, 1.3), (-1.02, 1.18), (-1.10, 1.05), (-.90, .98), (-1.0, .84), (-.78, .77), (-.86, .64), (-.6, .55), (-.5, .3)], M['rubber'], upright=True)]
    for o in parts: o.scale.y = 1/cos(TILT)
    save(faded(shoot(-4.3, 4.3, 4.3), lambda x, y: ((x*x+y*y)**.5-3.99)/.07), 'dish')          # the outside of the bowl would show below the ring
def cap():
    """The top of the stick, with the shadow it throws into the dish."""
    clean(); M = stock(); up = .95
    rim = [(-.62, .8), (-.52, 1.55), (-.40, 1.82), (-.30, 1.90)]
    for i in range(4): z = -.27+.09*i; rim += [(z, 1.90), (z+.02, 1.93), (z+.05, 1.93), (z+.07, 1.90)]
    rim += [(.16, 1.86), (.21, 1.74), (.20, 1.62)]
    parts = [lathe('edge', [(-.62, .1)]+rim+[(.12, 1.52), (.0, 1.5), (-.1, .1)], M['rubber'], upright=True, n=160), lathe('collar', [(.06, 1.62), (.15, 1.60), (.18, 1.55), (.17, 1.48), (.08, 1.45)], M['steel'], upright=True, n=160, open_=True),
             lathe('top', [(-.3, .01), (-.3, 1.46), (.09, 1.46), (.12, 1.42), (.07, 1.15), (.02, .75), (.0, .4), (-.005, .01)], M['satin'], upright=True, n=160), lathe('stem', [(-3, .5), (-.5, .5)], M['steel'], upright=True)]
    for o in parts: o.scale.y = 1/cos(TILT); o.location.z = up
    floor = slab('floor', rounded(30, 30, 1), -.8, -.6, M['dark']); floor.is_shadow_catcher = True
    v = up*sin(TILT); save(faded(shoot(v-3.9, v+3.9, 3.9), lambda x, y: ((x*x+y*y)**.5-2.1)/1.4), 'cap', alpha=80)
def hinge():
    """One knuckle between two caps: the page repeats it as often as the width asks for."""
    clean(); M = stock(); r = .52
    slab('channel', rounded(40, 1.5, .02), -1.2, -.62, M['void'])
    for x in (-3.4, 0, 3.4):
        a, b = x-1.66, x+1.66
        lathe('barrel', [(a, .3), (a, r-.05), (a+.05, r), (b-.05, r), (b, r-.05), (b, .3)], M['gun'])
        for c in (a+.24, b-.24): lathe('band', [(c-.05, r-.1), (c-.05, r+.018), (c+.05, r+.018), (c+.05, r-.1)], M['polished'])
    lathe('pin', [(-20, .34), (20, .34)], M['steel']); save(shoot(-.62, .62, 5.1), 'hinge')
def plate():
    """A piece of brushed metal that repeats without a seam. Noise shaped in the frequency domain closes on itself."""
    import numpy as np
    n = 384; rng = np.random.default_rng(7); fx, fy = np.meshgrid(np.fft.fftfreq(n)*n, np.fft.fftfreq(n)*n); a = np.zeros((n, n))
    for along, across, much in ((3, 170, 1.), (9, 190, .7)):
        shape = np.exp(-(fx/along)**2-(fy/across)**2); shape[0, 0] = 0; layer = np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n)))*shape).real; a += much*layer/layer.std()
    a = 1+.05*a/a.std(); Image.fromarray(np.clip(np.stack([a*c for c in (39, 45, 53)], -1), 0, 255).astype('uint8')).save(OUT/'plate.webp', 'WEBP', quality=72, method=6)
    print('plate', (OUT/'plate.webp').stat().st_size/1000, 'kB')

parts = {'quadrant': quadrant, 'lever': lever, 'key': key, 'key-down': lambda: key('key-down', .05), 'bezel': bezel, 'dish': dish, 'cap': cap, 'hinge': hinge, 'plate': plate}
if __name__ == '__main__':
    if '--film' in sys.argv:
        a = sys.argv[sys.argv.index('--film')+1:]; film([int(k) for k in a[1:] if k.isdigit()], a[0])
    else:
        for name in [k for k in sys.argv[1:] if k in parts] or parts: parts[name]()
