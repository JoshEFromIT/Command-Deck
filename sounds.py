"""Sound effects and ambiences, layered from CC0 recordings and shaped noise.

Every cue is a short recipe: recordings cut, slowed and filtered, laid over synthesised weight
or air, put in a room and levelled. Loops repeat without a seam: noise shaped in the frequency
domain is periodic by construction, and recordings are cross-faded into a period. Each loop file
holds one period and a little more, so a player can loop any window of exactly that length.

The recordings come from two npm packages (sources and authors in dist/credits.txt):

    npm pack game-sound-effects@0.2.6 fastmotion-sfx@0.7.0     # unpack each one
    python3 sounds.py <game-sound-effects> <fastmotion-sfx>            # everything
    python3 sounds.py <game-sound-effects> <fastmotion-sfx> tick ok    # a selection

Needs numpy and ffmpeg.
"""
import subprocess
import sys
from pathlib import Path
import numpy as np

SR = 44100
OUT = Path(__file__).parent/'dist'/'sound'
PACKS = [Path(sys.argv[1])/'public'/'sounds', Path(sys.argv[2])/'sounds']
cues, loops = {}, {}
count = lambda secs: int(round(secs*SR))

# ---- Material

def take(name, start=0., secs=None, speed=1.):
    """A recording as mono samples, peak 1. `speed` below 1 slows it down and lowers it."""
    path = next(p for root in PACKS for ext in ('.mp3', '.flac') if (p := root/(name+ext)).exists())
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)[count(start):]
    x = x[:count(secs)] if secs else x
    x = x/(np.abs(x).max()+1e-9)
    return x if speed == 1 else np.interp(np.arange(0, len(x)-1, speed), np.arange(len(x)), x)

def shape(n, points):
    """An envelope or a pitch curve through (seconds, value) points, eased between them."""
    t, (xs, ys) = np.arange(n)/SR, zip(*points)
    i = np.clip(np.searchsorted(xs, t, 'right')-1, 0, len(xs)-2)
    xs, ys = np.array(xs, float), np.array(ys, float)
    u = np.clip((t-xs[i])/np.maximum(1e-6, xs[i+1]-xs[i]), 0, 1)
    return ys[i]+(ys[i+1]-ys[i])*(u*u*(3-2*u))

def spectrum(x, gain):
    """Filter by a gain over frequency. Works on (n,) and (n, 2)."""
    f = np.fft.rfftfreq(len(x), 1/SR)
    g = gain(np.maximum(f, 1e-3))
    return np.fft.irfft(np.fft.rfft(x, axis=0)*(g if x.ndim == 1 else g[:, None]), len(x), axis=0)

def band(x, lo=0, hi=0, order=2):
    """Butterworth slopes: keep what lies between `lo` and `hi`."""
    n = 2*order
    return spectrum(x, lambda f: (1/np.sqrt(1+(lo/f)**n) if lo else 1)*(1/np.sqrt(1+(f/hi)**n) if hi else 1))

def air(secs, lo, hi, seed, slope=1., order=2):
    """Noise between two frequencies, falling with pitch. Periodic, level 1."""
    x = np.random.default_rng(seed).standard_normal(count(secs))
    x = band(spectrum(x, lambda f: (f/500)**(-slope/2)), lo, hi, order)
    return x/x.std()

def drift(secs, rate, seed, lo=0., hi=1.):
    """A slow random wander between two values, `rate` turns a second. Periodic."""
    x = np.random.default_rng(seed).standard_normal(count(secs))
    x = spectrum(x, lambda f: np.exp(-(f/rate)**2)*(f > .01))
    return lo+(hi-lo)*(.5+.5*np.tanh(x/x.std()*.9))

def voice(pitch, secs, partials=((1, 1),), detune=0.):
    """Added sine waves. `pitch` is a number or a curve; `detune` doubles each one, a few cents off."""
    n = count(secs)
    phase = 2*np.pi*np.cumsum(np.broadcast_to(np.asarray(pitch, float), n))/SR
    out = sum(a*np.sin(k*phase+k) for k, a in partials)
    return out+sum(a*np.sin(k*(1+detune)*phase+2*k) for k, a in partials) if detune else out

def bell(pitch, secs, decay, partials=((1, 1), (2, .3), (3.01, .1)), attack=.004):
    """A struck tone; the higher parts die first."""
    t = np.arange(count(secs))/SR
    return sum(a*np.sin(2*np.pi*pitch*k*t)*np.exp(-t*k**.7/decay) for k, a in partials)*np.minimum(1, t/attack)*np.minimum(1, (secs-t)/.02)

saw = [(k, 1/k) for k in range(1, 14)]

# ---- Assembly

def lay(secs, *parts):
    """Mix (samples, at, gain, pan) onto a stereo strip."""
    mix = np.zeros((count(secs), 2))
    for x, at, gain, *pan in parts:
        i, p = count(at), (pan[0] if pan else 0)
        x = x[:max(0, len(mix)-i)]
        if x.ndim == 1:
            x = np.stack([x*np.cos((p+1)*np.pi/4), x*np.sin((p+1)*np.pi/4)], 1)*1.414
        mix[i:i+len(x)] += x*gain
    return mix

def room(x, secs=.6, wet=.2, bright=3800, seed=3):
    """The space around a sound: a decaying tail, a little different in each ear."""
    n = count(secs)
    ir = np.random.default_rng(seed).standard_normal((n, 2))*np.exp(-6.2*np.arange(n)/n)[:, None]
    ir = band(ir, 140, bright, 1)
    ir[:count(.008)] *= .2
    ir /= np.sqrt((ir**2).sum(0))
    size = len(x)
    tail = np.fft.irfft(np.fft.rfft(x, size+n, axis=0)*np.fft.rfft(ir, size+n, axis=0), size+n, axis=0)[:size]
    return x+tail*wet

warm = lambda x, drive: np.tanh(x*drive)/np.tanh(drive)
wide = lambda secs, lo, hi, seed, slope=1.: np.stack([air(secs, lo, hi, seed, slope), air(secs, lo, hi, seed+100, slope)], 1)

def cycle(x, secs, fade=1.):
    """Make a recording periodic: its overrun is faded into its beginning."""
    n, k = count(secs), count(fade)
    x = np.resize(x, (n+k, *x.shape[1:])) if len(x) < n+k else x[:n+k]
    w = np.sin(np.linspace(0, np.pi/2, k))
    w = w if x.ndim == 1 else w[:, None]
    out = x[:n].copy()
    out[:k] = out[:k]*w+x[n:]*w[::-1]
    return out

def strew(secs, parts, seed, gain=(.4, 1), spread=.8):
    """Scatter short sounds round a loop. Those that run over the end come in at the start."""
    rng, out, n = np.random.default_rng(seed), np.zeros((count(secs), 2)), count(secs)
    for x in parts:
        i, p, g = rng.integers(n), rng.uniform(-spread, spread), rng.uniform(*gain)
        at = (i+np.arange(len(x))) % n
        for c, k in enumerate((np.cos((p+1)*np.pi/4), np.sin((p+1)*np.pi/4))):
            np.add.at(out[:, c], at, x*g*k*1.414)
    return out

def cue(kbps=56, peak=.8, mono=False):
    return lambda f: cues.setdefault(f.__name__.strip('_'), (f, kbps, peak, mono))
def loop(secs, kbps=56, level=.11):
    return lambda f: loops.setdefault(f.__name__.strip('_'), (f, secs, kbps, level))

# ---- Console. Quiet, short and rounded: heard hundreds of times in a session.

@cue(48, .5, True)
def tick():
    parts = []
    for i, f in enumerate((1318, 1245, 1397, 1175)):
        parts += [(bell(f, .2, .03, ((1, 1), (2.7, .22))), i*.3, .5), (band(take('interface/click-tap-medium'), 300, 5200), i*.3, .5)]
    return room(lay(1.2, *parts), .22, .16, 3200)

@cue(56, .5)
def ok():
    return room(lay(.8, (bell(784, .4, .09), 0, .8, -.12), (bell(1174.7, .5, .13), .075, .7, .12), (air(.1, 500, 2600, 4)*shape(count(.1), [(0, 0), (.01, .05), (.1, 0)]), 0, 1)), .6, .24)

@cue(56, .6)
def warn():
    note = lambda f: bell(f, .3, .12, ((1, 1), (1.012, .8), (2, .4), (3, .22)), .01)
    return room(lay(1., *[(note(f), t, .6) for f, t in ((622, 0), (466, .15), (622, .36), (466, .51))]), .5, .2, 2600)

@cue(56, .55)
def shift():
    # The lever falling into a notch: a dry steel click and the weight behind it. Four takes, for a hand that runs through several.
    parts = []
    for i, (fast, deep) in enumerate(((.92, .6), (.86, .56), (.97, .63), (.9, .53))):
        parts += [(band(take('mechanical/mechanical-switch-heavy', speed=fast), 420, 6800), i*.4, .62), (band(take('mechanical/mechanical-latch-light', speed=fast*.8), 900, 7600), i*.4+.004, .26), (band(take('impacts/impact-light-soft', speed=deep), 60, 900), i*.4+.006, .8)]
    return room(lay(1.6, *parts), .16, .1, 2800)

@cue(56, .72)
def latch():
    # Over the ridge and home into the hyperdrive gate: the edge gives, then the lever lands on its stop.
    ring = bell(312, .7, .16, ((1, 1), (2.76, .5), (5.4, .22)), .002)
    return room(lay(1.1, (band(take('mechanical/mechanical-ratchet-heavy', secs=.12, speed=.8), 300, 6000), 0, .3), (band(take('mechanical/mechanical-lock-heavy', speed=.72), 120, 6500), .05, .9), (take('impacts/impact-medium-soft', speed=.55), .062, .95), (ring, .066, .05)), .34, .16, 2600)

@cue(56, .5)
def scan():
    secs, parts = 2.6, []
    for i in range(3):
        n = count(1.1)
        parts += [(band(take('digital/digital-scan-subtle', speed=.8-.07*i), 260, 3600), i*.62, .3, (-.5, .5, 0)[i]),
                  (voice(shape(n, [(0, 330+110*i), (.55, 660+140*i), (1.1, 440+120*i)]), 1.1, ((1, 1), (2, .2)), .004)*shape(n, [(0, 0), (.4, .22), (1.1, 0)]), i*.62, .8, (-.3, .3, 0)[i])]
    return room(lay(secs, *parts, (air(secs, 400, 2400, 8)*shape(count(secs), [(0, 0), (1.2, .035), (2.6, 0)]), 0, 1)), 1.1, .3)

@cue(56, .55)
def radio():
    squelch = air(.5, 900, 3000, 12)*shape(count(.5), [(0, 0), (.01, .16), (.07, .03), (.4, .02), (.5, 0)])
    return room(lay(1.3, (squelch, 0, 1), (bell(698.5, .3, .1), .09, .55, -.1), (bell(1046.5, .3, .09), .19, .5, .1), (bell(880, .6, .2), .31, .5)), .7, .24)

@cue(56, .6)
def oxygen():
    note = bell(587, .34, .2, ((1, 1), (2, .5), (3, .3), (5, .1)), .02)
    return room(lay(2.2, *[(note, i*.32, .6) for i in range(3)], (air(1.2, 700, 4200, 21, .4)*shape(count(1.2), [(0, 0), (.2, .11), (1.2, 0)]), .95, 1)), .8, .22, 2600)

@cue(48, .42)
def chirps():
    # Fifteen things a console might say to itself, .8 s apart. No two are the same phrase.
    rng, scale, parts = np.random.default_rng(41), [523, 587, 698, 784, 880, 1046, 1175, 1397, 1568], []
    for i in range(15):
        if i % 5 == 4:         # a burst of data
            for j in range(rng.integers(6, 11)):
                parts.append((bell(rng.choice([1568, 1760, 2093, 2349]), .07, .014), i*.8+j*.047, rng.uniform(.12, .3), rng.uniform(-.4, .4)))
        elif i % 5 == 3:       # a sweep
            n = count(.42)
            parts.append((voice(shape(n, [(0, rng.choice(scale[:4])), (.42, rng.choice(scale[4:]))]), .42, ((1, 1), (2, .15)))*shape(n, [(0, 0), (.12, .3), (.42, 0)]), i*.8, 1))
        else:                  # two to four notes
            for j in range(rng.integers(2, 5)):
                parts.append((bell(rng.choice(scale), .2, rng.uniform(.03, .08)), i*.8+j*rng.choice([.07, .09, .12]), rng.uniform(.3, .55), rng.uniform(-.3, .3)))
    return room(band(lay(12.2, *parts), 0, 3800, 1), .3, .26, 2600)

# ---- Doors, clamps and legs: mass, motors, and something that locks.

@cue(64, .85)
def couple():
    slam = lay(2.6, (take('impacts/impact-deep-hard', speed=.9), .42, 1.), (take('cinematic-hits/cinematic-metal-big', speed=.82), .42, .8), (take('mechanical/mechanical-lock-heavy', speed=.5), .3, .5), (take('impacts/impact-heavy-hard', speed=.7), .58, .45, .3))
    n = count(.5)
    servo = voice(shape(n, [(0, 58), (.4, 92), (.5, 80)]), .5, saw[:9])*shape(n, [(0, 0), (.1, .14), (.42, .12), (.5, 0)])
    hissed = take('opengameart/hiss-1', speed=.62)
    return room(lay(2.8, (band(servo, 60, 1500), 0, 1), (slam, 0, 1), (band(hissed, 500, 5200), .66, .16, -.2)), 1.5, .3, 2200)

@cue(64, .7)
def gear():
    secs, n = 2.7, count(2.15)
    motor = voice(shape(n, [(0, 46), (.35, 82), (1.8, 88), (2.15, 60)]), 2.15, saw)*(.7+.3*drift(2.15, 14, 5))*shape(n, [(0, 0), (.16, 1), (1.95, .9), (2.15, 0)])
    slide = band(np.resize(take('mechanical/mechanical-slider-heavy', .1, .3, .42), n), 240, 3200)*shape(n, [(0, 0), (.3, 1), (1.9, .8), (2.15, 0)])
    lock = lay(.6, (take('impacts/impact-heavy-firm', speed=.62), 0, 1), (take('mechanical/mechanical-latch-heavy', speed=.5), .03, .7), (take('impacts/impact-deep-soft'), 0, .7))
    return room(lay(secs, (take('impacts/impact-medium-soft', speed=.7), 0, .4), (band(motor, 50, 1100), .02, .2), (slide, .02, .12), (lock, 2.08, .9)), .9, .24, 2400)

@cue(64, .85)
def touch():
    dust = air(1.6, 180, 3400, 31)*shape(count(1.6), [(0, 0), (.05, .2), (.3, .1), (1.6, 0)])
    return room(lay(2.2, (take('impacts/impact-deep-firm', speed=.86), 0, 1), (take('booms-and-bass/boom-hit-soft', speed=.9), 0, .7), (take('impacts/impact-heavy-soft', speed=.55), .09, .5, -.4), (take('impacts/impact-heavy-soft', speed=.5), .15, .45, .4),
        (band(take('opengameart/hiss-2', speed=.55), 400, 4200), .12, .16), (band(take('rpg-audio/creak3', speed=.5), 90, 1400), .3, .13, .3), (dust, 0, .5)), 1.1, .22, 2400)

@cue(64, .6)
def lift():
    secs, n = 2.8, count(2.5)
    hum = voice(shape(n, [(0, 62), (.7, 104), (1.8, 104), (2.5, 66)]), 2.5, ((1, 1), (2, .5), (3, .25), (4, .16)), .006)*shape(n, [(0, 0), (.4, 1), (1.9, .9), (2.5, 0)])
    rush = air(2.5, 160, 900, 6)*shape(n, [(0, 0), (.9, .16), (1.7, .16), (2.5, 0)])
    return room(lay(secs, (take('impacts/impact-medium-soft', speed=.6), 0, .35), (hum, .04, .24), (rush, .04, 1), (take('impacts/impact-medium-soft', speed=.7), 2.42, .25)), .7, .2, 2000)

@cue(56, .7)
def transit():
    parts = [(bell(f, 1.1, .34, ((1, 1), (2, .12), (4, .05)), .006), .02+.17*i, .42, (-.2, .1, .2)[i]) for i, f in enumerate((587.3, 740, 880))]
    n = count(1.7)
    pull = voice(shape(n, [(0, 48), (1.7, 160)]), 1.7, ((1, 1), (2, .5), (3, .3), (5, .12)), .005)*shape(n, [(0, 0), (.6, .22), (1.3, .2), (1.7, 0)])
    return room(lay(2.6, *parts, (take('whooshes/whoosh-slow-soft', speed=.6), .7, .3), (pull, .75, 1)), 1.4, .32, 2600)

@cue(56, .6)
def transfer():
    # A curtain of small bells that gathers, holds and thins out again.
    rng, secs, parts = np.random.default_rng(17), 2.7, []
    for t in np.sort(rng.beta(1.8, 1.8, 74))*1.7:
        parts.append((bell(rng.choice([1046, 1175, 1397, 1568, 1760, 2093, 2349, 2794, 3136]), .6, rng.uniform(.06, .17), ((1, 1), (2.01, .14)), .02), t, rng.uniform(.05, .15), rng.uniform(-.8, .8)))
    n = count(2.4)
    pad = sum(voice(f*shape(n, [(0, .985), (1.2, 1), (2.4, 1.01)]), 2.4, ((1, 1), (2, .2)), .005) for f in (220, 330, 495))*shape(n, [(0, 0), (1., .07), (2.4, 0)])
    return room(lay(secs, *parts, (pad, 0, 1), (air(2.4, 1800, 7000, 9, .3)*shape(n, [(0, 0), (1.1, .035), (2.4, 0)]), 0, 1)), 1.6, .42, 5200)

@cue(56, .5)
def pour():
    n = count(2.)
    stream = air(2., 500, 3600, 14, .5)*drift(2., 9, 15, .4, 1)*shape(n, [(0, 0), (.12, .16), (1.7, .13), (2., 0)])
    fill = voice(shape(n, [(0, 320), (2., 760)]), 2., ((1, 1),))*drift(2., 12, 16, 0, 1)*shape(n, [(0, 0), (.2, .05), (1.7, .06), (2., 0)])
    return room(lay(2.6, (take('impacts/impact-light-soft', speed=1.3), 0, .2), (stream, .15, 1), (fill, .15, 1), (band(take('opengameart/pour-2', secs=2.2), 300, 4000), .1, .3)), .35, .16)

@cue(56, .75)
def welder():
    rng, parts = np.random.default_rng(23), []
    for t, d in ((0, .55), (.75, .8), (1.75, .42)):
        n = count(d)
        buzz = voice(100, d, saw)*drift(d, 40, int(t*10)+2, .3, 1)*shape(n, [(0, 0), (.015, .16), (d-.03, .13), (d, 0)])
        parts += [(band(buzz, 90, 3000), t, 1), (band(take('opengameart/electric-1', rng.uniform(0, 3), d), 700, 7000)*shape(n, [(0, 0), (.01, 1), (d-.03, .8), (d, 0)]), t, .42)]
        parts += [(bell(rng.uniform(1800, 4200), .06, .01), t+d+rng.uniform(0, .25), rng.uniform(.05, .13), rng.uniform(-.6, .6)) for _ in range(7)]
    return room(lay(2.6, *parts), .7, .2, 4200)

# ---- Flight

@cue(56, .75)
def thrust():
    n = count(1.7)
    return room(lay(1.8, (band(take('booms-and-bass/bass-rumble-medium'), 30, 300), 0, .7), (air(1.7, 45, 520, 2, 1.6)*shape(n, [(0, 0), (.5, .3), (1.7, 0)]), 0, 1), (voice(shape(n, [(0, 44), (.8, 78), (1.7, 70)]), 1.7, saw[:6])*shape(n, [(0, 0), (.5, .12), (1.7, 0)]), 0, 1)), .6, .15, 1800)

@cue(64, .85)
def ignite():
    n = count(2.1)
    burn = np.resize(take('sci-fi-sounds/thrusterFire_003', speed=.9), n)*shape(n, [(0, 0), (.06, 1), (.5, .7), (2.1, 0)])
    return room(lay(2.3, (take('impacts/impact-deep-hard'), 0, .8), (take('booms-and-bass/bass-sub-drop-short'), 0, .5), (burn, 0, .8), (wide(2.1, 220, 3800, 33)*shape(n, [(0, 0), (.05, .2), (.4, .1), (2.1, 0)])[:, None], 0, 1)), .8, .2, 2600)

@cue(56, .6)
def fieldon():
    n = count(1.5)
    chord = sum(a*voice(f*shape(n, [(0, .6), (1.1, 1), (1.5, 1)]), 1.5, ((1, 1), (2, .3)), .005) for f, a in ((55, 1), (110, .6), (165, .35), (277, .12)))
    return room(lay(1.6, (chord*shape(n, [(0, 0), (.6, .2), (1.5, 0)]), 0, 1), (air(1.5, 300, 1500, 44)*shape(n, [(0, 0), (.7, .1), (1.5, 0)]), 0, 1), (take('impacts/impact-medium-soft', speed=.6), 0, .3)), .7, .2, 2200)

@cue(56, .55)
def fieldoff():
    n = count(1.1)
    chord = sum(a*voice(f*shape(n, [(0, 1), (1.1, .55)]), 1.1, ((1, 1), (2, .3)), .005) for f, a in ((55, 1), (110, .6), (165, .35)))
    return room(lay(1.2, (chord*shape(n, [(0, .1), (.1, .2), (1.1, 0)]), 0, 1), (air(1.1, 260, 1300, 45)*shape(n, [(0, .03), (.15, .08), (1.1, 0)]), 0, 1), (take('impacts/impact-medium-soft', speed=.55), .06, .4)), .6, .18, 2000)

@cue(56, .7)
def puff():
    # Five short bursts of cold gas, one every nine tenths of a second: valve, rush, and the push felt in the frame.
    parts = []
    for i, (length, pitch) in enumerate(((.34, 1.), (.26, 1.12), (.42, .9), (.3, .97), (.38, 1.06))):
        n = count(.84)
        jet = wide(.84, 320*pitch, 5200*pitch, 140+i, .7)*(.75+.25*drift(.84, 14, 150+i))[:, None]*shape(n, [(0, 0), (.012, .62), (.06, .42), (length, .3), (length+.22, 0), (.84, 0)])[:, None]
        gas = band(take('opengameart/hiss-'+str(1+i % 4), speed=.62*pitch), 240, 5200)[:n]
        gas = np.pad(gas, (0, n-len(gas)))*shape(n, [(0, 0), (.015, 1), (length, .7), (length+.2, 0), (.84, 0)])
        body = air(.84, 38, 150, 160+i, 1.5)*shape(n, [(0, 0), (.02, .5), (length, .24), (length+.3, 0), (.84, 0)])
        valve = band(take('impacts/impact-medium-soft', speed=.8*pitch), 60, 1800)
        parts += [(jet, i*.9, .5), (gas, i*.9, .34), (body, i*.9, 1), (valve, i*.9, .4)]
    return room(lay(4.5, *parts), .5, .12, 2600)

@cue(56, .75)
def gust():
    n = count(2.3)
    return room(lay(2.4, (band(take('whooshes/whoosh-slow-medium', speed=.46), 60, 2600), 0, .8), (wide(2.3, 110, 1500, 51)*shape(n, [(0, 0), (.9, .24), (2.3, 0)])[:, None], 0, 1), (air(2.3, 28, 90, 52, 1.5)*shape(n, [(0, 0), (.9, .4), (2.3, 0)]), 0, 1)), .6, .14, 2000)

@cue(64, .8)
def splash():
    n = count(2.9)
    sheet = wide(2.9, 240, 6500, 61, .8)*shape(n, [(0, 0), (.05, .5), (.35, .3), (1.1, .14), (2.9, 0)])[:, None]
    return room(lay(3.2, (take('impacts/impact-deep-hard', speed=.8), 0, 1), (take('booms-and-bass/boom-hit-medium', speed=.8), .02, .7), (sheet, .02, .8), (take('opengameart/splash-3', speed=.62), .1, .5, -.4), (take('opengameart/splash-3', speed=.74), .28, .45, .4), (take('opengameart/ocean_wave-4', speed=.9), .7, .35)), .9, .16, 3600)

@cue(64, .7)
def surface():
    n = count(2.6)
    run = wide(2.6, 300, 7000, 63, .7)*shape(n, [(0, 0), (.3, .3), (1., .16), (2.6, 0)])[:, None]
    return room(lay(2.9, (take('opengameart/ocean_wave-4', speed=.8), 0, .6), (run, 0, .8), (take('opengameart/splash-3', speed=.8), .3, .4, -.3), (take('opengameart/splash-3', speed=1.1), 1., .25, .5)), .7, .14, 4200)

@cue(56, .55)
def sonar():
    n = count(3.4)
    ping = voice(shape(n, [(0, 1046), (3.4, 1038)]), 3.4, ((1, 1), (2, .06)))*np.exp(-np.arange(n)/SR/.42)*np.minimum(1, np.arange(n)/count(.012))
    return room(lay(3.6, (ping, 0, .8), (ping*.4, .62, .3, .5), (ping*.3, 1.18, .22, -.6)), 3., .7, 1500)

# ---- Hyperdrive: a chord wound up until it breaks, the crack of leaving, the fall out of it.

@cue(64, .8)
def warp():
    secs, n = 2.7, count(2.45)
    wind = [(0, 1), (1.4, 1.7), (2.45, 4)]
    chord = sum(a*voice(f*shape(n, wind), 2.45, saw[:8], .006) for f, a in ((41, 1), (61.5, .7), (82, .5), (123, .28)))
    t = np.arange(n)/SR
    beat = .72+.28*np.sin(2*np.pi*np.cumsum(shape(n, [(0, 3), (2.45, 21)]))/SR)
    rise = air(2.45, 500, 6500, 71, .4)*shape(n, [(0, 0), (1.4, .05), (2.35, .24), (2.45, 0)])
    return room(lay(secs, (band(chord, 35, 2400)*beat*shape(n, [(0, 0), (.5, .1), (2.3, .22), (2.45, 0)]), 0, 1), (rise, 0, 1), (band(take('risers-and-fallers/riser-2s-strong'), 200, 5200), .22, .35)), .9, .2, 3200)

@cue(64, .95)
def jumpin():
    n = count(3.1)
    fall = voice(shape(n, [(0, 220), (.5, 70), (3.1, 34)]), 3.1, saw[:7], .008)*shape(n, [(0, 0), (.02, .3), (.8, .14), (3.1, 0)])
    return room(lay(3.4, (take('cinematic-hits/cinematic-thunder-massive'), 0, 1), (take('booms-and-bass/boom-drop-strong'), 0, .9), (band(fall, 30, 1800), 0, 1), (band(take('risers-and-fallers/faller-4s-strong'), 160, 5600), 0, .5)), 1.6, .26, 3200)

@cue(64, .9)
def jumpout():
    inward = band(take('reverse-whooshes/reverse-whoosh-medium-strong', speed=.8), 120, 5200)
    at = len(inward)/SR-.17
    return room(lay(3., (inward, 0, .7), (take('booms-and-bass/boom-hit-strong', speed=.85), at, 1), (take('booms-and-bass/bass-sub-drop-medium'), at, .6), (band(take('shimmers/shimmer-long-soft', speed=.7), 300, 4200), at+.05, .1)), 1.8, .3, 3400)

# ---- Weapons and wounds

@cue(64, .85)
def beam():
    n = count(1.15)
    body = voice(shape(n, [(0, 262), (.05, 131), (1.15, 98)]), 1.15, saw, .009)*shape(n, [(0, 0), (.006, .34), (.22, .2), (1.15, 0)])
    edge = air(1.15, 1100, 6200, 81, .3)*drift(1.15, 46, 82, .3, 1)*shape(n, [(0, 0), (.004, .22), (.2, .06), (1.15, 0)])
    return room(lay(1.9, (take('sci-fi-sounds/laserLarge_002', speed=.72), 0, .75), (take('impacts/impact-deep-firm'), 0, .6), (band(body, 70, 3400), 0, .8), (edge, 0, .8)), 1.4, .3, 2600)

@cue(64, .85)
def launch():
    n = count(1.7)
    rocket = np.resize(take('sci-fi-sounds/thrusterFire_002', speed=1.15), n)*shape(n, [(0, 0), (.05, .8), (.3, .6), (1.7, 0)])
    return room(lay(2.2, (take('impacts/impact-heavy-hard', speed=.6), 0, .9), (band(take('whooshes/whoosh-medium-hard', speed=.8), 100, 5200), .02, .6, -.2), (rocket, .04, .7), (air(1.7, 500, 5600, 85, .6)*shape(n, [(0, 0), (.06, .2), (1.7, 0)]), .04, 1, .2)), 1.1, .24, 2800)

@cue(64, .9)
def torpedo():
    n = count(2.2)
    whum = voice(shape(n, [(0, 168), (.12, 84), (2.2, 45)]), 2.2, ((1, 1), (2, .6), (3, .34), (4, .2), (6, .1)), .007)*(.75+.25*np.sin(2*np.pi*11*np.arange(n)/SR))*shape(n, [(0, 0), (.02, .4), (.5, .24), (2.2, 0)])
    return room(lay(2.8, (take('impacts/impact-deep-hard', speed=.8), 0, 1), (take('booms-and-bass/boom-drop-medium'), 0, .7), (whum, .03, .9), (air(2.2, 700, 4200, 87, .5)*shape(n, [(0, 0), (.05, .13), (.7, .05), (2.2, 0)]), .03, 1), (band(take('shimmers/shimmer-medium-soft', speed=.6), 200, 3000), .08, .2)), 1.6, .3, 2400)

@cue(56, .8)
def pulse():
    n = count(.75)
    drop = voice(shape(n, [(0, 520), (.12, 150), (.75, 62)]), .75, saw[:9], .01)*shape(n, [(0, 0), (.008, .3), (.75, 0)])
    return room(lay(1.5, (take('sci-fi-sounds/laserLarge_004', speed=.62), 0, .8), (band(drop, 60, 2600), 0, 1), (take('impacts/impact-heavy-soft', speed=.7), 0, .5)), 1.2, .3, 2000)

@cue(64, .9)
def impact():
    return room(lay(2.2, (take('impacts/impact-heavy-hard', speed=.7), 0, .8), (take('sci-fi-sounds/lowFrequency_explosion_001', speed=.8), 0, 1), (band(take('sci-fi-sounds/explosionCrunch_002', speed=.7), 50, 1500), .03, .4), (band(take('impact-sounds/impactMetal_heavy_002', speed=.6), 100, 2600), .12, .2, .5)), 1.3, .28, 1900)

@cue(72, .97)
def hit():
    rng, parts = np.random.default_rng(91), []
    for i in range(11):        # what was not bolted down
        parts.append((band(take('impact-sounds/impact'+rng.choice(['Plate_light', 'Metal_light', 'Metal_medium', 'Tin_medium'])+'_00'+str(rng.integers(0, 5)), speed=rng.uniform(.6, 1.)), 160, 4200), .1+rng.exponential(.32), rng.uniform(.05, .17), rng.uniform(-.9, .9)))
    return room(warm(lay(3., (take('cinematic-hits/cinematic-slam-massive'), 0, 1), (take('cinematic-hits/cinematic-metal-massive', speed=.84), .01, .8), (take('impacts/impact-deep-hard'), 0, .7), (band(take('sci-fi-sounds/explosionCrunch_003', speed=.8), 45, 1300), .02, .5), *parts), 1.3), 1.5, .24, 2400)

@cue(64, .9)
def rupture():
    n = count(2.9)
    jet = wide(2.9, 420, 5200, 95, .5)*(.6+.4*drift(2.9, 7, 96))[:, None]*shape(n, [(0, 0), (.02, .55), (.35, .26), (2.9, 0)])[:, None]
    whistle = air(2.9, 1250, 1500, 97, 0, 5)*drift(2.9, 3, 98, .2, 1)*shape(n, [(0, 0), (.5, .1), (2.9, 0)])
    tear = band(take('rpg-audio/metalPot2', speed=.34), 80, 2400)
    return room(lay(3.2, (take('impacts/impact-deep-hard'), 0, 1), (take('cinematic-hits/cinematic-metal-big', speed=.7), 0, .7), (jet, .01, .7), (whistle, .01, 1), (tear, .06, .45, -.4), (band(take('rpg-audio/creak1', speed=.32), 60, 1500), .5, .3, .4)), 1.2, .24, 3000)

# ---- What falls down outside: floors, slabs, dust and columns of water

mining = lambda i, speed: band(take('impact-sounds/impactMining_00'+str(i % 5), speed=speed), 60, 2600)
plates = lambda i, speed: band(take('impact-sounds/impactPlate_heavy_00'+str(i % 5), speed=speed), 50, 1900)

@cue(64, .95)
def collapse():
    # A tower going down: a shudder, floor after floor, then the weight of all of it and the dust.
    secs, n, rng, parts = 7.4, count(7.2), np.random.default_rng(301), []
    for i in range(17):        # the floors, faster and louder as they fall
        at = .35+3.5*(i/17)**.72
        parts.append((mining(i, rng.uniform(.34, .5)), at, .16+.3*i/17, rng.uniform(-.5, .5)))
        parts.append((plates(i+2, rng.uniform(.4, .62)), at+.05, .1+.2*i/17, rng.uniform(-.6, .6)))
    for i in range(20):        # what comes down after it
        parts.append((mining(i, rng.uniform(.55, 1.05)), 4.1+rng.exponential(.8), rng.uniform(.04, .16), rng.uniform(-.9, .9)))
    glass = [(band(take('impact-sounds/impactGlass_heavy_00'+str(i % 5), speed=rng.uniform(.6, .9)), 900, 6000), .2+rng.uniform(0, 3.2), rng.uniform(.03, .08), rng.uniform(-.8, .8)) for i in range(9)]
    rumble = air(7.2, 22, 170, 302, 1.6)*drift(7.2, 6, 303, .55, 1)*shape(n, [(0, 0), (.5, .1), (3.6, .5), (4.4, .42), (7.2, 0)])
    dust = wide(7.2, 180, 2400, 304, 1.1)*drift(7.2, 3, 305, .6, 1)[:, None]*shape(n, [(0, 0), (1, .03), (4.1, .2), (5, .13), (7.2, 0)])[:, None]
    return room(warm(lay(secs, (rumble, 0, 1), (dust, 0, 1), (take('booms-and-bass/boom-drop-strong', speed=.7), 3.7, .8), (take('sci-fi-sounds/lowFrequency_explosion_000', speed=.55), 3.8, .7), *parts, *glass), 1.2), 2.4, .24, 1900)

@cue(64, .9)
def rubble():
    rng, n, parts = np.random.default_rng(311), count(3.4), []
    for i in range(26):
        parts.append((mining(i, rng.uniform(.5, 1.1)), rng.exponential(.55), rng.uniform(.08, .32), rng.uniform(-.9, .9)))
    fall = wide(3.4, 160, 3200, 312, 1.)*drift(3.4, 9, 313, .3, 1)[:, None]*shape(n, [(0, 0), (.05, .22), (.8, .1), (3.4, 0)])[:, None]
    return room(lay(3.8, (take('impacts/impact-deep-hard', speed=.6), 0, 1), (plates(1, .4), .02, .6), (fall, 0, 1), *parts), 1.6, .24, 2300)

@cue(64, .9)
def plume():
    # A blast under water: a thud from below, the column going up, and all of it coming back down.
    n = count(4.4)
    up = wide(4.4, 160, 5200, 321, .8)*shape(n, [(0, 0), (.12, .4), (.8, .16), (1.5, .05), (4.4, 0)])[:, None]
    down = wide(4.4, 420, 8200, 322, .5)*drift(4.4, 7, 323, .55, 1)[:, None]*shape(n, [(0, 0), (1, .02), (1.9, .24), (2.7, .13), (4.4, 0)])[:, None]
    return room(lay(4.8, (take('sci-fi-sounds/lowFrequency_explosion_001', speed=.6), 0, 1), (take('booms-and-bass/boom-hit-strong', speed=.7), 0, .8), (up, .03, 1), (down, 0, 1), (take('opengameart/splash-3', speed=.5), .12, .5, -.4), (take('opengameart/splash-5', speed=.6), 1.7, .4, .5), (take('opengameart/ocean_wave-4', speed=.8), 2.1, .4)), 1.5, .2, 3000)

@cue(64, .95)
def rail():
    # Stored current let go at once: the crack of the slug, the rails ringing, the air closing behind it.
    n, t = count(2.6), np.arange(count(2.6))/SR
    crack = wide(.3, 1100, 9000, 401, .2)*shape(count(.3), [(0, 1), (.012, .6), (.06, .12), (.3, 0)])[:, None]
    ring = sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*d) for f, a, d in ((206, 1, 2.6), (411, .7, 3.4), (633, .5, 4.4), (987, .34, 6), (1471, .2, 8)))
    tear = wide(2.6, 260, 3600, 402, .8)*drift(2.6, 12, 403, .4, 1)[:, None]*shape(n, [(0, 0), (.02, .4), (.4, .13), (2.6, 0)])[:, None]
    fall = np.sin(2*np.pi*np.cumsum(shape(n, [(0, 150), (.16, 62), (.8, 34), (2.6, 28)]))/SR)*shape(n, [(0, 1), (.3, .5), (1.4, 0), (2.6, 0)])
    return room(warm(lay(2.8, (take('impacts/impact-deep-hard'), 0, .9), (take('booms-and-bass/boom-hit-strong', speed=.9), 0, .8), (band(take('opengameart/electric-1', 0, .3), 900, 8000), 0, .5), (crack, 0, .9), (ring, 0, .22), (fall, 0, .7), (tear, .01, 1)), 1.4), 1.9, .24, 2800)

@cue(64, .95)
def thunder():
    # A stroke near by: the air torn open, the clap, and the rest of it rolling in from further off.
    n = count(7.4)
    roll = wide(7.4, 20, 240, 411, 1.5)*(drift(7.4, 4.2, 412, .16, 1)**1.4)[:, None]*shape(n, [(0, 0), (.18, .25), (.42, 1), (1.7, .5), (2.7, .66), (4.4, .26), (7.4, 0)])[:, None]
    tear = wide(1.1, 620, 7600, 413, .5)*(drift(1.1, 46, 414, 0, 1)**2)[:, None]*shape(count(1.1), [(0, 0), (.05, .5), (.34, .8), (.5, .2), (1.1, 0)])[:, None]
    return room(warm(lay(7.6, (tear, 0, .8), (roll, 0, 1), (take('booms-and-bass/boom-drop-strong', speed=.8), .3, .8), (take('sci-fi-sounds/lowFrequency_explosion_000', speed=.45), .36, .7)), 1.3), 3.4, .4, 1500)

@cue(64, .9)
def roll():
    # The same from far away: no crack is left of it, only the sky moving furniture.
    n = count(8.6)
    deep = wide(8.6, 18, 150, 421, 1.7)*(drift(8.6, 2.6, 422, .12, 1)**1.5)[:, None]*shape(n, [(0, 0), (.7, .5), (1.6, 1), (3.1, .55), (4.6, .74), (6.6, .3), (8.6, 0)])[:, None]
    return room(warm(lay(8.8, (deep, 0, 1), (band(take('opengameart/thunder-1', speed=.62), 24, 420), .5, .5), (take('sci-fi-sounds/lowFrequency_explosion_000', speed=.32), 1.1, .35)), 1.2), 4.2, .5, 700)

# ---- Loops

@loop(11)
def hum():
    # The ship herself: air through ducts, current in the walls, engines a long way aft. Her chord belongs to the
    # note of the drive, and the player bends both by the same amount, so the two never rub against each other.
    secs, t = 11, np.arange(count(11))/SR
    turns = lambda f: round(f*secs)/secs
    chord = np.stack([sum(a*np.sin(2*np.pi*turns(f+d*s/11)*t+k*1.7) for k, (f, a, d) in enumerate(((55.05, 1, 1), (73.4, .6, -1), (110.1, .4, 2), (146.8, .2, -2), (220.2, .1, 3)))) for s in (0, 1)], 1)
    ducts = wide(secs, 48, 420, 61, 1.3)*drift(secs, .3, 62, .75, 1)[:, None]
    vents = wide(secs, 500, 2600, 64, 1.1)*drift(secs, .2, 65, .7, 1)[:, None]
    return chord*.34+ducts*.5+vents*.085

@loop(16, 64, .12)
def drive():
    # Cruising. One deep note, and enough of its overtones that a small speaker carries it as well; under it the
    # weight of the drive, over it the rush of what she is burning. Nothing in it beats faster than a slow breath.
    # The player raises the pitch and opens the top as she goes faster.
    secs, t = 16, np.arange(count(16))/SR
    turns = lambda f: round(f*secs)/secs
    note = [sum(a*drift(secs, .13+.015*k, 300+40*side+k, .6, 1)*(np.sin(2*np.pi*turns(36.7*k)*t+1.3*k)+.6*np.sin(2*np.pi*turns(36.7*k*1.0032+.07*side)*t+2.1*k))
                for k, a in ((1, .3), (2, 1), (3, .7), (4, .56), (5, .24), (6, .4), (8, .3), (9, .13), (10, .1), (12, .13), (16, .05))) for side in (0, 1)]
    weight = wide(secs, 34, 260, 311, 1.7)*drift(secs, .3, 312, .82, 1)[:, None]
    grain = cycle(band(take('sci-fi-sounds/spaceEngineLow_000', speed=.74), 70, 620), secs, 1.4)
    rush = wide(secs, 260, 1500, 313, 1.7)*drift(secs, .22, 314, .72, 1)[:, None]
    flow = wide(secs, 900, 5200, 315, 1.5)*drift(secs, .3, 316, .6, 1)[:, None]
    breath = 1+.09*np.sin(2*np.pi*turns(.31)*t)
    return (np.stack(note, 1)*.36+weight*.42+grain[:, None]*.34+rush*.3)*breath[:, None]+flow*.11

@loop(10, 64, .12)
def surge():
    # The drive under load, while she gathers way or burns past her rating: the same note an octave up with an edge
    # on it, and pressure behind it.
    secs, t = 10, np.arange(count(10))/SR
    turns = lambda f: round(f*secs)/secs
    edge = np.stack([sum(np.sin(2*np.pi*turns(73.4*k*(1+.002*side))*t+k*k*.7)/k**1.15*drift(secs, .5, 330+k+20*side, .5, 1) for k in range(1, 15)) for side in (0, 1)], 1)
    roar = wide(secs, 60, 900, 331, 1.2)*drift(secs, 1.6, 332, .72, 1)[:, None]
    fire = cycle(band(take('sci-fi-sounds/thrusterFire_003', speed=.62), 160, 2600), secs, 1.4)
    return warm(edge*.34+roar*.5+fire[:, None]*.5+wide(secs, 700, 4200, 333, 1.2)*.12, .9)

@loop(9)
def wind():
    secs = 9
    rush = wide(secs, 90, 3400, 1, 1.15)*drift(secs, 1.1, 5, .55, 1)[:, None]
    ring = np.stack([air(secs, 250, 380, 7, 0, 4)*drift(secs, .5, 8, .1, 1), air(secs, 560, 820, 9, 0, 4)*drift(secs, .4, 10, 0, .8)], 1)
    buffet = air(secs, 24, 85, 11, 1.4)*drift(secs, 2.6, 12, .05, 1)**2
    return rush*.55+ring*.13+buffet[:, None]*.75

@loop(8, 64)
def fury():
    secs = 8
    fire = cycle(take('sci-fi-sounds/thrusterFire_001', speed=.78), secs)
    body = wide(secs, 38, 760, 21, 1.5)*drift(secs, 5, 22, .5, 1)[:, None]
    crackle = strew(secs, [band(take('freesound/matchstick-1' if i % 3 else 'freesound/frying_sizzle-1', .1+.02*(i % 9), .07, .7), 900, 7000) for i in range(70)], 23, (.05, .4))
    return warm(body*.36+(fire*1.6)[:, None]*.4+wide(secs, 700, 4200, 24, .8)*drift(secs, 8, 25, .15, 1)[:, None]*.13, 1.2)+crackle*.3

@loop(7, 64)
def jets():
    # Lift jets at work: a deep burn with grit in it, a rush over that, and a beat between engines.
    secs, t = 7, np.arange(count(7))/SR
    burn = cycle(band(take('sci-fi-sounds/spaceEngineLow_002', speed=.92), 30, 900), secs)
    grit = cycle(band(take('sci-fi-sounds/thrusterFire_002', speed=.8), 140, 3400), secs)
    body = wide(secs, 30, 420, 171, 1.5)*drift(secs, 4, 172, .7, 1)[:, None]
    rush = wide(secs, 380, 4800, 173, .9)*drift(secs, 6, 174, .75, 1)[:, None]
    beat = 1+.12*np.sin(2*np.pi*round(5.4*secs)/secs*t)
    return warm(((burn*1.3+grit*.8)[:, None]*.5+body*.62)*beat[:, None]+rush*.17, 1.1)

@loop(8)
def field():
    secs, t = 8, np.arange(count(8))/SR
    # Every pitch completes a whole number of turns in eight seconds, so the chord has no seam.
    chord = np.stack([sum(a*np.sin(2*np.pi*(f+d*s/8)*t+k) for k, (f, a, d) in enumerate(((55, 1, 3), (110, .55, 5), (165, .3, 4), (220.5, .16, 7), (277, .07, 6)))) for s in (0, 1)], 1)
    breath = wide(secs, 280, 1500, 31, .8)*(.8+.2*np.sin(2*np.pi*.25*t))[:, None]
    return chord*.6+breath*.16

@loop(12)
def deep():
    secs = 12
    weight = wide(secs, 22, 150, 35, 1.6)*drift(secs, .35, 36, .5, 1)[:, None]
    calls = [band(take('opengameart/bubbles-'+k, speed=s), 60, 900) for k, s in (('1', .5), ('4', .55), ('2', .5), ('1', .42))]
    creak = [band(take('rpg-audio/creak'+k, speed=s), 50, 700) for k, s in (('1', .22), ('2', .25), ('3', .2))]
    return weight*.7+room(strew(secs, calls, 37, (.2, .5))+strew(secs, creak, 38, (.2, .4)), 2., .6, 900)*.5

@loop(15, 64)
def shore():
    secs = 15
    waves = strew(secs, [band(take('opengameart/ocean_wave-'+k, speed=s), 70, 4200) for k, s in (('1', .7), ('2', .55), ('3', .5), ('4', .7), ('1', .85), ('4', .55), ('2', .7))], 41, (.5, .9), .7)
    gulls = strew(secs, [band(take('opengameart/seagull-'+k, speed=s), 900, 5200) for k, s in (('2', .95), ('4', 1.), ('5', .92))], 47, (.1, .3), .9)
    return waves*.5+wide(secs, 160, 2600, 43, 1.1)*drift(secs, .3, 44, .4, 1)[:, None]*.06+room(gulls, 1.8, .8, 3400)

@loop(14, 64)
def crowd():
    secs = 14
    people = np.stack([cycle(band(take('opengameart/crowd-1', a, speed=.96), 140, 2300), secs, .9) for a in (0, .37)], 1)
    steps = strew(secs, [band(take('impact-sounds/footstep_concrete_00'+str(i % 5), speed=.95+.02*(i % 4)), 120, 2600) for i in range(26)], 48, (.08, .3), .9)
    return room(people*.5+steps, 2.6, .6, 2000)

@loop(15, 64)
def park():
    secs = 15
    birds = strew(secs, [band(take('opengameart/bird-'+k, a, d, s), 1100, 6500) for k, a, d, s in (('3', 0, 1.2, .95), ('4', .1, 1.4, 1.), ('5', .8, 1.6, .9), ('3', 1.2, 1.2, 1.05), ('1', 1.6, 1.8, 1.), ('4', .1, 1.4, .9))], 53, (.15, .42), .95)
    water = np.stack([cycle(band(take('opengameart/water_flow-2', a, speed=.9), 260, 4600), secs, .8) for a in (0, .6)], 1)
    return room(birds, 1.4, .5, 4200)+water*.07+wide(secs, 200, 2400, 54, 1.)*drift(secs, .25, 55, .2, 1)[:, None]*.022

@loop(13, 64)
def works():
    secs = 13
    hum = cycle(band(take('freesound/generator-2', speed=.7), 40, 700), secs)
    knocks = strew(secs, [band(take('opengameart/clang-'+str(1+i % 4), speed=.42+.05*(i % 5)), 80, 2600) for i in range(9)], 57, (.2, .6), .9)
    sparks = strew(secs, [band(take('opengameart/electric-1', .4*i, .5+.2*(i % 3)), 1400, 7000) for i in range(5)], 58, (.03, .1), .8)
    steam = strew(secs, [band(take('opengameart/hiss-1', speed=.5), 600, 5000) for _ in range(3)], 59, (.05, .12), .9)
    return hum[:, None]*.2+room(knocks+sparks+steam, 3., .9, 2200)

@loop(6, 64, .13)
def scrape():
    # Plating dragged over stone: a howl from the metal, and grit under it.
    secs = 6
    grind = np.stack([cycle(band(take('rpg-audio/metalPot2', a, speed=.3), 90, 2200), secs) for a in (0, .1)], 1)
    howl = sum(air(secs, f, f*1.06, 330+i, 0, 5)*drift(secs, 2.2, 340+i, 0, 1)**2*a for i, (f, a) in enumerate(((174, 1), (262, .7), (391, .5), (610, .3))))
    grit = wide(secs, 260, 4200, 351, .7)*(drift(secs, 14, 352, .1, 1)**2)[:, None]
    knocks = strew(secs, [mining(i, .5+.07*(i % 5)) for i in range(26)], 353, (.1, .5), .7)
    return warm(grind*.8+howl[:, None]*.42+grit*.34+knocks*.8+wide(secs, 24, 130, 354, 1.4)*.5, 1.3)

@loop(5, 64, .12)
def lance():
    # The beam held on: the chord of its first strike, and the crackle of air along it.
    secs, t = 5, np.arange(count(5))/SR
    chord = np.stack([sum(a*np.sin(2*np.pi*round(f*(1+d*s))*t+k*1.3) for k, (f, a, d) in enumerate(((98, 1, .012), (147, .8, -.01), (196, .5, .008), (294, .34, -.006), (441, .2, .009), (588, .12, 0)))) for s in (0, 1)], 1)
    flutter = (.7+.3*np.sin(2*np.pi*23*t))[:, None]
    edge = wide(secs, 900, 6200, 381, .5)*(drift(secs, 38, 382, .2, 1)**2)[:, None]
    return warm(chord*.6*flutter+wide(secs, 60, 420, 383, 1.2)*.3, 1.4)+edge*.3

@loop(16, 56)
def siren():
    # The city's own warning, a long way off: two slow horns a little out of step.
    secs, t = 16, np.arange(count(16))/SR
    def horn(low, high, turns, start):
        sweep = low+(high-low)*(.5-.5*np.cos(2*np.pi*turns*t/secs+start))**.8
        phase = 2*np.pi*np.cumsum(sweep)/SR
        phase += (2*np.pi*np.round(phase[-1]/2/np.pi)-phase[-1])*t/secs      # whole turns: no seam
        return sum(a*np.sin(k*phase) for k, a in ((1, 1), (2, .5), (3, .34), (4, .14), (5, .1)))
    a, b = horn(196, 392, 2, 0), horn(185, 370, 2, 1.3)
    return room(np.stack([a*.8+b*.4, a*.4+b*.8], 1)*drift(secs, .5, 361, .7, 1)[:, None], 3.6, 1.1, 1500)

@loop(14, 56)
def city():
    # Streets from above: tyres on wet stone, far horns, trains.
    secs = 14
    cars = np.stack([cycle(band(take('freesound/traffic-'+k, 0, speed=.8), 90, 1700), secs, .9) for k in ('2', '4')], 1)
    return room(cars*.6+wide(secs, 60, 900, 371, 1.3)*drift(secs, .4, 372, .6, 1)[:, None]*.4, 2.4, .7, 1500)

@loop(13, 64)
def rain():
    # Steady rain on open ground, with single drops close by on plating.
    secs = 13
    fall = np.stack([cycle(band(take('opengameart/rain-'+k, a), 180, 8200), secs, 1.1) for k, a in (('1', .4), ('2', .3))], 1)
    drops = strew(secs, [band(take('impact-sounds/impactPlate_light_00'+str(i % 5), 0, .12, 1.5+.07*(i % 9)), 1600, 7800) for i in range(46)], 381, (.02, .1), .9)
    return room(fall*.8+drops*.5+wide(secs, 90, 520, 382, 1.4)*.12, 1.2, .4, 3600)

@loop(12, 64)
def blaze():
    # A big fire near by: the draught roaring through it, and wood cracking inside.
    secs = 12
    roar = wide(secs, 34, 520, 391, 1.5)*drift(secs, 3.2, 392, .5, 1)[:, None]
    near = np.stack([cycle(band(take('opengameart/campfire-'+k), 160, 7600), secs, .8) for k in ('1', '2')], 1)
    cracks = strew(secs, [band(take('freesound/matchstick-1', .1+.02*(i % 7), .06, .8), 1100, 6800) for i in range(38)]+[band(take('opengameart/twig_snap-'+str(1+i % 2), speed=.7+.05*(i % 5)), 300, 5200) for i in range(11)], 393, (.05, .3))
    return warm(roar*.75+near*.55, 1.1)+cracks*.42

# ---- Output

def write(name, x, kbps, mono):
    x = x.mean(1, keepdims=True) if mono else x
    raw = (np.clip(x, -1, 1)*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', str(kbps)+'k', str(OUT/(name+'.mp3'))], input=raw, check=True)
    print('%-10s %5.2f s  peak %.2f  level %.3f  %4d KB' % (name, len(x)/SR, np.abs(x).max(), np.sqrt((x**2).mean()), (OUT/(name+'.mp3')).stat().st_size//1024))

wanted = sys.argv[3:]
for name, (make, kbps, peak, mono) in cues.items():
    if wanted and name not in wanted:
        continue
    x = band(make(), 24)
    end = count(.05)
    x[-end:] *= np.linspace(1, 0, end)[:, None]
    write(name, x/np.abs(x).max()*peak, kbps, mono)
for name, (make, secs, kbps, level) in loops.items():
    if wanted and name not in wanted:
        continue
    x = make()
    x = x/np.sqrt((x**2).mean())*level
    x = warm(x, .9)
    x = x/max(1, np.abs(x).max()/.97)
    write(name, np.concatenate([x, x[:count(1.)]]), kbps, False)
