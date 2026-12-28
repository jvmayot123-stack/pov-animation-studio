# Telephone long form: cut the nine ElevenLabs files into lines, process them (Pip pitched up a little with a cold
# echo, the voice outside the door muffled, the phone call band-limited, far/under-the-floor echoes), lay them on the
# story timeline, synthesize every SFX and the score, mix to -14 LUFS, and write src/tel/plan_tel.json (lines with
# lip envelopes, events, lightning flashes) plus out/Telephone.srt.
# Run from the project root:  python3 audio/mix_tel.py
import json, math, os, re, subprocess, tempfile, wave
import numpy as np
from scipy import signal

SR = 48000
HZ = 60
VO = 'vo_src/tel'
rng = np.random.default_rng(11)
A = json.load(open('audio/tel_align.json'))
WORDS = json.load(open('audio/tel_words.json'))


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


SRC = {k: load(f'{VO}/{k}.mp3') for k in A}
PRE = {'SAM': 'S', 'TESSA_a': 'T', 'TESSA_b': 'TA', 'MILO': 'M', 'JADA': 'J', 'BEN': 'B', 'PIP': 'P', 'RAY': 'R', 'MOM': 'MO'}
CHAR = {'TESSA_a': 'TESSA', 'TESSA_b': 'TESSA'}
CLIPS = {}
for key, res in A.items():
    for r in res:
        lid = f"{PRE[key]}{r['i'] + 1:02d}"
        tags = ' '.join(re.findall(r'\[([^\]]*)\]', r['text']))
        CLIPS[lid] = {'src': key, 'spk': CHAR.get(key, key), 's0': r['s0'], 'e0': r['e0'], 'text': re.sub(r'\s*\[[^\]]*\]\s*', ' ', r['text']).strip(), 'tags': tags}

THOUGHT = {'S01', 'S02', 'S16', 'S17', 'S21', 'S22', 'S26', 'S27', 'S32', 'S33'}
DEFAULT_FX = {'S09': 'muffled', 'S10': 'muffled', 'S12': 'muffled', 'S13': 'muffled', 'S15': 'muffled', 'T19': 'muffled', 'P14': 'muffled_pip',
              'M14': 'muffled', 'M15': 'under', 'T22': 'far', 'R04': 'phone', 'R05': 'phone', 'R06': 'phone', 'R07': 'phone', 'S05': 'ghost'}
PIPC = 'rubberband=pitch=1.07,highpass=f=110,apad=pad_dur=0.6,aecho=0.85:0.45:47|103:0.20|0.11'
FX = {
    'none': None,
    'pip': PIPC,
    'muffled': 'lowpass=f=1100,lowpass=f=1100,highpass=f=120,apad=pad_dur=0.3,aecho=0.8:0.35:18|31:0.25|0.15,volume=2.2',
    'muffled_pip': PIPC + ',lowpass=f=1100,lowpass=f=1100,volume=2.2',
    'phone': 'highpass=f=380,highpass=f=380,lowpass=f=3200,lowpass=f=3200,acompressor=threshold=0.1:ratio=4:attack=5:release=60,volume=1.6',
    'video': 'highpass=f=450,highpass=f=450,lowpass=f=2700,lowpass=f=2700,acompressor=threshold=0.1:ratio=5:attack=5:release=60,volume=1.8',
    'far': 'lowpass=f=2600,apad=pad_dur=1.2,aecho=0.8:0.72:170|340|520:0.38|0.24|0.12,volume=0.9',
    'under': 'rubberband=pitch=0.96,lowpass=f=800,lowpass=f=900,apad=pad_dur=1.2,aecho=0.8:0.7:90|210|330:0.45|0.3|0.15,volume=1.6',
    'ghost': 'rubberband=pitch=0.955,apad=pad_dur=0.7,aecho=0.8:0.5:35|80:0.3|0.18',
    'tessa_ghost': 'rubberband=pitch=0.93,apad=pad_dur=0.9,aecho=0.85:0.6:60|140:0.35|0.2',
    'scream_far': 'rubberband=pitch=1.18,lowpass=f=2200,apad=pad_dur=1.6,aecho=0.8:0.75:200|420|650:0.4|0.25|0.14,volume=0.8',
}
OFF_FX = {'muffled', 'muffled_pip', 'phone', 'video', 'far', 'under', 'ghost'}


def ffx(x, chain):
    if not chain:
        return x
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, 'a.f32'), os.path.join(d, 'b.f32')
        x.astype(np.float32).tofile(a)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', a, '-af', chain, '-f', 'f32le', '-ar', str(SR), '-ac', '1', b], check=True)
        return np.fromfile(b, np.float32).astype(np.float64)


def clip(lid):
    c = CLIPS[lid]
    x = SRC[c['src']][int(c['s0'] * SR):int(c['e0'] * SR)].copy()
    f = int(0.01 * SR)
    x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x


# per-source loudness match (active speech RMS), so every character sits at the same level before acting dynamics
def act_rms(x):
    w = SR // 10
    r = np.array([np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(0, len(x) - w, w)])
    r = r[r > np.percentile(r, 40)]
    return np.sqrt(np.mean(r ** 2))
SRC_G = {k: 0.1 / act_rms(v) for k, v in SRC.items()}
SRC_G['RAY'] *= 0.95; SRC_G['MOM'] *= 0.95

# ------------------------------------------------------------------------------------------------------------------
# the story timeline.  L <id> [gap] [@tag] [fx=..] [mouth=..]   E <name> <dur> [gap]
# gap = seconds after the previous item ends (negative = cuts in early); L default 0.32, E default 0.08
TL = r"""
E co_black 0.7 0
L P06 0 @co
E co_door 0.35 0.3
L S13 0 @co
E co_closet 0.7 0.35
L P15 0 @co
E co_light 2.4 0.15
E co_lantern 0.55 0
L P17 0 @co
E title 3.6 0.25
E part1 2.6 0.1
E p1_ext 4.2 0.1
L R01 0.2
L T01
L R02
L M01 0.25
L R03 0.2
E door_shut 3.6 0.15
L J01 0.1
L B01 0.25
L M02 0.25
E pip_flash 2.6 0.2
L M03 0.1
L P01 0.3
L P02 0.45
L T02 0.25
L P03 0.25
L S01 0.4
L T03 0.3
E line_up 3.0 0.1
L P04 0.2
L P05 0.35
E cup_ear 2.2 0.15
L P06 0.1
L S02 0.35
L S03 1.0
L T04 1.0
L M04 1.0
L J02 1.0
L B02 0.9
E thunder1 2.2 0.1
L P07 0.1
L M05 0.25
L T05 0.25
L J03 0.3
E swing 1.3 0.05
L S04 0.05
L P08 0.3
E blowout 2.2 0.1
L S05 0.25
L S06 0.1
E relight 2.8 0.1
E choice1 6.4 0.3
E chose1 2.4 0.05
E part2 2.6 0.05
L S07 0.4
L T06 0.25
E reline 2.4 0.1
L T07 0.3
L J04 1.0
L M06 1.0
L P09 1.0
L B03 1.0
L S08 0.6
L T08 0.25
L P10 0.15
L M07 0.15
L J05 0.25
E closet_swing 1.8 -0.1
L J06 0.1
E sweep 2.6 0.1
L J07 0.1
L M08 0.3
L T09 0.25
L B04 0.35
L P11 0.35
E pip_leaves 2.2 0.1
L T10 -0.4
E knock1 2.8 0.1
L S09 0.1
E turn 1.3 0.05
L S10 0.1
L M09 0.3
L S11 0.2
L T11 0.3
L J08 0.3
E creep 2.8 0.1
L TA01 0.1
E wait_rain 2.4 0.1
L S12 0.1
L M10 0.2
L J09 0.3
E rattle 2.6 0.1
L S13 -0.3
E tap 3.8 0.1
L J10 0.1
E choice2 6.4 0.3
E chose2 2.4 0.05
E part3 2.6 0.05
L S14 0.4
L S15 0.5
E pip_return 3.0 0.15
L J11 0.1
L P12 0.35
L S16 0.4
E backdoor 4.4 0.1
L S17 0.1
E slam_back 3.4 0.1
L B05 0.1
L S18 0.3
E turn_rug 1.8 0.1
L T12 0.2
L M11 0.15
L T13 0.25
L P13 0.4
L T14 0.25
L S19 0.2
L T15 -0.12
E hands 2.2 0.05
L T16 0.05
L M12 0.15
E flash2 2.0 0.1
L T17 0.1
L M13 0.3
E choice3 6.4 0.3
E chose3 2.4 0.05
E part4 2.6 0.05
L S20 0.4
L T18 0.3
E closet_shut 3.0 0.1
L S21 0.2
E phone_flicker 2.4 0.1
L S22 0.1
E water 3.8 0.1
L S23 0.05
L T19 0.4 mouth=TESSA
L P14 0.2 mouth=PIP
E muffled_chain 3.0 0.1
L M14 0.1 mouth=MILO
E eye 2.6 0.1
L P15 0.05
L S24 0.15
E door_open 2.2 0.05
L S25 0.05
L T20 0.25
L P16 0.4
L J12 0.3
E phone_pick 1.6 0.1
L B06 0.1
L J13 0.25
E video 1.0 0.15
L M14 0.1 @vid fx=video
E video_splash 3.4 0
L B07 0.2
E window_scare 3.2 0.1
L S26 0.1
E truck 1.2 0.15
L S27 0
E truck_end 1.4 0.1
E choice4 6.4 0.3
E chose4 2.4 0.05
E part5 2.6 0.05
L S28 0.4
L J14 0.25
E dial 2.2 0.1
L R04 0.05
L S29 0.25
L R05 -0.12
L S30 0.3
E static 2.6 0.1
L R06 0.05
L S31 0.3
L R07 0.25
E phone_dies 2.6 -0.1
L S32 0.1
L J15 0.3
E lantern_grows 2.4 0.1
L P17 0.05
L T21 0.3
L P18 0.3
L T01 0.4 @pipvoice fx=tessa_ghost mouth=PIP
E chase_out 0.9 0.2
E chase_f1 1.3 0
E chase_f2 1.3 0
L M15 0.1
E chase_crash 1.5 0.1
L T22 0.05 mouth=TESSA
E chase_f3 1.4 0.1
L B08 0.05
E hide 3.0 0.1
L TA02 0.1
E count_steps 1.6 0.1
L P19 0.05
L P20 0.4
E peek 4.2 0.2
E flare 0.5 0
L P21 0.05
E choice5 6.4 0.3
E chose5 2.4 0.05
E part6 2.6 0.05
L S33 0.4
L S34 0.3
L P22 0.25
L S35 0.25
L P23 0.25
L P24 0.3
L S36 0.25
L S37 0.25
L P25 0.35
E water_rise 2.2 0.1
L S38 0.3
L T23 1.0
L J16 1.0
L B09 1.2
E flicker 1.6 0.1
L P26 0.1
L S39 0.25
L P27 0.3
E burst 4.2 0.1
E bath_run 4.4 0.1
E tub 1.6 0.05
L S40 0.05
L T24 0.15
E tug 2.6 0.1
L TA03 0.05
L J17 0.15
E ben_step 1.6 0.1
L B10 0.05
E throw 3.8 0.1
E burst_out 1.2 0
L M16 0.05
L T25 0.2
E headlights 3.6 0.2
L R08 0.05
L T26 0.5
L J18 0.45
L B11 0.45
L M17 0.45
L S41 0.45
E silence6 2.8 0.1
L R09 0.05
L S42 0.5
L R10 0.6
L M18 0.5
E footprints 3.4 0.1
L R11 0.1
E next_day 2.6 0.3
L MO01 0.1
L S43 0.3
L MO02 0.3
L S44 0.4
L MO03 0.3
E pip_steps 2.4 0.1
L P28 0.05
E end_card 8.0 0.6
"""

items = []
t = 0.0
place = {}   # instance key -> dict
ev = {}
for raw in TL.strip().split('\n'):
    p = raw.split()
    if not p:
        continue
    if p[0] == 'E':
        name, dur = p[1], float(p[2])
        gap = float(p[3]) if len(p) > 3 else 0.08
        s = t + gap
        assert name not in ev, name
        ev[name] = (s, s + dur)
        t = s + dur
    else:
        lid = p[1]
        gap = 0.32; tag = ''; fx = None; mouth = None
        for q in p[2:]:
            if q.startswith('@'): tag = q
            elif q.startswith('fx='): fx = q[3:]
            elif q.startswith('mouth='): mouth = q[6:]
            else: gap = float(q)
        c = CLIPS[lid]
        if fx is None:
            fx = DEFAULT_FX.get(lid, 'pip' if c['spk'] == 'PIP' else 'none')
        key = lid + tag
        assert key not in place, key
        s = t + gap
        place[key] = {'lid': lid, 's': s, 'fx': fx, 'mouth': mouth}
        t = s + (c['e0'] - c['s0'])
DUR = round(t + 0.3, 2)
N = int(DUR * SR) + SR
print('duration', DUR, 's =', f'{int(DUR // 60)}:{DUR % 60:04.1f}')

# ------------------------------------------------------------------------------------------------------------------
# voice track + lip envelopes
def band(x, lo, hi):
    sos = signal.butter(4, [lo, hi], 'bandpass', fs=SR, output='sos')
    return signal.sosfiltfilt(sos, x)


def envelope(x):
    h = SR // HZ
    n = len(x) // h + 1
    def rms(b):
        pad = np.zeros(n * h); pad[:len(b)] = b
        return np.sqrt(np.mean(pad.reshape(n, h) ** 2, axis=1) + 1e-12)
    b = band(x, 300, 2600)
    r = rms(b)
    ref = 20 * np.log10(np.percentile(r, 97) + 1e-9)
    db = 20 * np.log10(r) - ref
    db = np.convolve(db, np.ones(2) / 2, mode='same')
    Wn = 7
    lm = np.array([db[max(0, i - Wn):i + Wn + 1].max() for i in range(n)])
    syl = np.clip((db - lm + 11) / 11, 0, 1)
    gate = np.clip((lm + 30) / 10, 0, 1) * np.clip((db + 40) / 10, 0, 1)
    o = (syl * gate) ** 0.8
    env = np.zeros(n); v = 0.0
    for i in range(n):
        v = v + (o[i] - v) * (0.7 if o[i] > v else 0.5)
        env[i] = v
    # the band filter rings at the clip's first sample: a lone spike that flashed the mouth open before the first word
    if env[0] > 0.15 and env[1] <= env[0] * 0.6:
        i = 0
        while i + 1 < n and env[i + 1] <= env[i]:
            env[i] = 0.0; i += 1
        if env[i] < 0.05: env[i] = 0.0
    lo_ = rms(band(x, 250, 1000)); hi_ = rms(band(x, 1800, 5000))
    shp = np.clip((20 * np.log10(hi_ / lo_) + 22) / 22, 0, 1)
    sm = np.zeros(n); v = 0.5
    for i in range(n):
        v = v + (shp[i] - v) * 0.35 if env[i] > 0.05 else v + (0.5 - v) * 0.1
        sm[i] = v
    return env, sm


voice = np.zeros(N)
lines_out = []
for key, pl in place.items():
    lid = pl['lid']; c = CLIPS[lid]
    x = clip(lid) * SRC_G[c['src']]
    y = ffx(x, FX[pl['fx']])
    at = pl['s']
    g = {'muffled': 0.85, 'muffled_pip': 0.8, 'far': 0.7, 'under': 0.75, 'phone': 0.9, 'video': 0.8}.get(pl['fx'], 1.0)
    i0 = int(at * SR)
    voice[i0:i0 + len(y)] += y[:N - i0] * g
    if lid == 'P27':
        # her voice cracks into ALL their voices at once: the four chain whispers stretched under her line
        for j, (o, gg) in enumerate((('S38', 0.34), ('T23', 0.3), ('J16', 0.3), ('B09', 0.34))):
            ox = clip(o) * SRC_G[CLIPS[o]['src']]
            ratio = len(ox) / len(x)
            oy = ffx(ox, f'rubberband=tempo={ratio:.4f},apad=pad_dur=0.5,aecho=0.8:0.5:40|90:0.3|0.15')
            voice[i0:i0 + len(oy)] += oy[:N - i0] * gg
    kind = 'thought' if lid in THOUGHT else ('off' if pl['fx'] in OFF_FX else 'say')
    mouth = pl['mouth'] or (c['spk'] if kind == 'say' else None)
    env, shp = envelope(x)
    ws = [w for w in WORDS[c['src']] if w['s'] >= c['s0'] - 0.05 and w['e'] <= c['e0'] + 0.1]
    words = [{'w': w['w'].strip(), 's': round(at + w['s'] - c['s0'], 3), 'e': round(at + w['e'] - c['s0'], 3)} for w in ws]
    lines_out.append({'id': key, 'line': lid, 'spk': c['spk'], 'mouth': mouth, 'kind': kind, 'fx': pl['fx'], 'tags': c['tags'],
                      's': round(at, 3), 'e': round(at + c['e0'] - c['s0'], 3), 'text': c['text'], 'words': words,
                      'env': [round(float(e), 3) for e in env], 'shp': [round(float(e), 2) for e in shp]})
lines_out.sort(key=lambda l: l['s'])
L1 = {l['id']: l for l in lines_out}

# ------------------------------------------------------------------------------------------------------------------
# SFX: every sound goes into a category; each category is levelled against the speech at the end
CATS = {}
def st(cat, x, at, g=1.0, pan=0.0):
    if at < 0 or at >= DUR:
        return
    CATS.setdefault(cat, []).append((int(at * SR), np.asarray(x, np.float32), g * math.cos((pan + 1) * math.pi / 4) * 1.414, g * math.sin((pan + 1) * math.pi / 4) * 1.414))


def sos(kind, f, order=2):
    return signal.butter(order, f, kind, fs=SR, output='sos')
def lp(x, f, o=2): return signal.sosfilt(sos('lowpass', f, o), x)
def hp(x, f, o=2): return signal.sosfilt(sos('highpass', f, o), x)
def bp(x, lo, hi, o=2): return signal.sosfilt(sos('bandpass', [lo, hi], o), x)
def noise(sec): return rng.standard_normal(int(sec * SR))
def kk(sec): return np.arange(int(sec * SR)) / SR
def fade(x, a=0.005, d=0.02):
    x = x.copy(); na = max(1, int(a * SR)); nd = max(1, int(d * SR))
    x[:na] *= np.linspace(0, 1, na); x[-nd:] *= np.linspace(1, 0, nd)
    return x
E = lambda k: ev[k][0]
Ee = lambda k: ev[k][1]
S = lambda k: L1[k]['s']
Se = lambda k: L1[k]['e']

# lightning flashes for the picture (time, strength); thunder follows each one
FLASH = []
def lightning(t0, a, delay=None, rumble=None):
    FLASH.append((round(t0, 3), a))
    d = delay if delay is not None else (0.15 + (1 - a) * 1.6)
    thunder(t0 + d, a, rumble or (3.5 + 2.5 * a))


def thunder(at, a, dur):
    k = kk(dur)
    env = np.zeros(len(k))
    for _ in range(6 + int(a * 6)):
        c = rng.uniform(0, dur * 0.6); w = rng.uniform(0.15, 0.7)
        env += np.exp(-((k - c) / w) ** 2) * rng.uniform(0.3, 1.0)
    env *= np.exp(-k * 0.6) * np.clip(k / 0.05, 0, 1)
    rum = lp(noise(dur), 160, 4) * 2.2 + lp(noise(dur), 500, 2) * 0.5
    x = rum * env
    if a > 0.6:
        cn = int(0.25 * SR)
        crack = hp(noise(0.25), 300) * np.exp(-np.arange(cn) / (0.05 * SR)) * 1.4
        x[:cn] += crack
    st('thunder', fade(x, 0.01, 0.5), at, 0.35 + 0.65 * a, rng.uniform(-0.4, 0.4))


def rain_bed():
    k = N
    for pan in (-0.85, 0.85):
        r = hp(lp(rng.standard_normal(k).astype(np.float32), 7000), 500) * 0.06
        drops = np.zeros(k, np.float32)
        idx = rng.integers(0, k - 800, int(DUR * 45))
        tmpl = (np.exp(-np.arange(600) / 50) * np.sin(np.arange(600) * 0.6)).astype(np.float32)
        for i in idx:
            drops[i:i + 600] += tmpl * rng.uniform(0.04, 0.2)
        roof = lp(rng.standard_normal(k).astype(np.float32), 900) * 0.08
        st('rain', ((r + drops * 0.3 + roof) * RAIN_ENV).astype(np.float32), 0, 1.0, pan)


def wind(at, dur, a=1.0, pan=0.0):
    k = kk(dur)
    f = 300 + 500 * np.sin(np.pi * k / dur)
    x = bp(noise(dur), 200, 1400) * (np.sin(np.pi * k / dur) ** 1.5)
    x = x + bp(noise(dur), 800, 3000) * 0.4 * (np.sin(np.pi * k / dur) ** 3)
    st('wind', fade(x, 0.05, 0.3), at, a, pan)


def thunk(at, g=1.0, f0=80, cat='door', pan=0.0):
    k = kk(0.5)
    x = (np.sin(2 * np.pi * (f0 + 60 * np.exp(-k * 30)) * k) + lp(noise(0.5), 700) * 0.9) * np.exp(-k * 12)
    st(cat, x, at, g, pan)


def click(at, g=1.0, cat='click', f=2500, pan=0.0):
    k = kk(0.04)
    x = (bp(noise(0.04), f * 0.7, f * 1.6) + np.sin(2 * np.pi * f * k) * 0.3) * np.exp(-k * 160)
    st(cat, x, at, g, pan)


def latch(at, g=1.0, pan=0.0):
    click(at, g, 'click', 1800, pan); click(at + 0.06, g * 0.7, 'click', 3200, pan)


def door_slam(at, g=1.0, pan=0.0):
    thunk(at, g, 70, 'slam', pan)
    k = kk(0.9)
    st('slam', lp(noise(0.9), 300) * np.exp(-k * 5) * 0.6, at + 0.01, g, pan)
    latch(at + 0.02, 0.6 * g, pan)


def creak(at, dur=1.2, g=1.0, f0=420, pan=0.0):
    k = kk(dur)
    f = f0 * (1 + 0.18 * np.sin(2 * np.pi * 0.7 * k) + 0.05 * rng.standard_normal(len(k)).cumsum() / np.sqrt(len(k)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    pulses = (np.sin(2 * np.pi * 38 * k) > 0.6).astype(float)
    x = (np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.3 * np.sin(3.03 * ph)) * (0.4 + 0.6 * pulses) * np.sin(np.pi * k / dur)
    st('creak', fade(bp(x, 200, 3000), 0.05, 0.1), at, g, pan)


def knock(at, g=1.0, pan=0.0, heavy=1.0):
    k = kk(0.35)
    x = (np.sin(2 * np.pi * (110 + 80 * np.exp(-k * 50)) * k) + bp(noise(0.35), 150, 1800) * 0.7) * np.exp(-k * (22 - 6 * heavy))
    st('knock', x, at, g, pan)


def rattle(at, dur, g=1.0, pan=0.0):
    tt = at
    while tt < at + dur:
        k = kk(0.06)
        x = (bp(noise(0.06), 1500, 6000) + np.sin(2 * np.pi * rng.uniform(1800, 2600) * k) * 0.5) * np.exp(-k * 70)
        st('rattle', x, tt, g * rng.uniform(0.6, 1.0), pan)
        tt += rng.uniform(0.045, 0.09)


def tap_glass(at, g=1.0, pan=0.0):
    k = kk(0.12)
    x = sum(np.sin(2 * np.pi * f * k + rng.uniform(0, 6)) * np.exp(-k * d) for f, d in ((2900, 45), (4100, 60), (5600, 80))) * 0.5
    x = x + bp(noise(0.12), 2000, 8000) * np.exp(-k * 120) * 0.5
    st('tap', x, at, g, pan)


def drip(at, g=1.0, pan=0.0):
    k = kk(0.09)
    f = 1400 * np.exp(-k * 9) + 500
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * 45)
    st('drip', x, at, g, pan)


def step(at, g=1.0, pan=0.0, wet=False):
    n = 0.16 if wet else 0.12
    k = kk(n)
    x = bp(noise(n), 120, 1800) * np.exp(-k / 0.025)
    x = x + np.sin(2 * np.pi * (90 + 40 * np.exp(-k * 40)) * k) * np.exp(-k * 30) * 0.5
    if wet:
        x = x + bp(noise(n), 1500, 5000) * np.exp(-((k - 0.05) / 0.03) ** 2) * 0.7
    st('wetsteps' if wet else 'steps', x, at, g, pan)


def steps(a, b, rate=0.5, g=1.0, pan=0.0, wet=False, people=1):
    for p_ in range(people):
        tt = a + p_ * rate * 0.37
        while tt < b:
            step(tt, g * rng.uniform(0.7, 1.0), pan + (p_ - people / 2) * 0.2, wet)
            tt += rate + rng.uniform(-0.03, 0.03)


def scrape(at, dur, g=1.0, pan=0.0):
    k = kk(dur)
    jit = (np.abs(np.sin(2 * np.pi * 23 * k + 3 * np.sin(2 * np.pi * 3 * k))) ** 3)
    x = bp(noise(dur), 2500, 7000) * jit * np.sin(np.pi * k / dur) ** 0.5
    x = x + np.sin(2 * np.pi * (3100 - 900 * k / dur) * k) * jit * 0.15
    st('scrape', fade(x, 0.02, 0.1), at, g, pan)


def clap(at, g=1.0):
    k = kk(0.08)
    st('clap', bp(noise(0.08), 700, 5000) * np.exp(-k * 70), at, g, -0.2)


def match(at, g=1.0):
    k = kk(0.35)
    x = bp(noise(0.35), 1500, 7000) * np.exp(-k * 9) * (0.5 + 0.5 * (np.abs(np.sin(2 * np.pi * 30 * k))))
    st('match', x, at, g, 0.1)
    k2 = kk(1.2)
    st('match', lp(noise(1.2), 1200) * np.exp(-k2 * 2.5) * np.clip(k2 / 0.05, 0, 1) * 0.6, at + 0.18, g, 0.1)


def whoosh(at, dur=0.6, g=1.0, rev=True, pan=0.0):
    k = kk(dur)
    e = (k / dur) ** 3 if rev else (1 - k / dur) ** 2
    st('whoosh', bp(noise(dur), 300, 6000) * e, at - (dur if rev else 0), g, pan)


def boom(at, g=1.0, dur=2.8):
    k = kk(dur)
    x = np.sin(2 * np.pi * (36 + 34 * np.exp(-k * 7)) * k) * np.exp(-k * 1.4) + lp(noise(dur), 140) * np.exp(-k * 2.8) * 0.6
    st('boom', x, at, g)


def splash(at, g=1.0, dur=1.2, pan=0.0):
    k = kk(dur)
    x = bp(noise(dur), 300, 6000) * np.exp(-k * 4) * np.clip(k / 0.01, 0, 1)
    x = x + lp(noise(dur), 400) * np.exp(-k * 6) * 1.2
    for _ in range(14):
        c = rng.uniform(0.05, dur * 0.8)
        x = x + np.sin(2 * np.pi * rng.uniform(600, 1800) * k) * np.exp(-((k - c) / 0.015) ** 2) * 0.4
    st('splash', fade(x, 0.003, 0.2), at, g, pan)


def bubbles(a, b, g=1.0, rate=9):
    tt = a
    while tt < b:
        k = kk(0.07)
        f = rng.uniform(300, 900) * (1 + k * 8)
        st('bubble', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * 50), tt, g * rng.uniform(0.4, 1), rng.uniform(-0.3, 0.3))
        tt += rng.exponential(1 / rate)


def water_trickle(a, dur, g=1.0, pan=0.0):
    k = kk(dur)
    x = bp(noise(dur), 400, 3500) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * k + np.sin(2 * np.pi * 1.3 * k))))
    st('water', fade(x * np.clip(k / 0.6, 0, 1), 0.1, 0.4), a, g, pan)


def hiss(at, dur=2.0, g=1.0):
    k = kk(dur)
    st('hiss', hp(noise(dur), 2500) * np.exp(-k * 1.5) * np.clip(k / 0.02, 0, 1), at, g)


def glitch(at, dur=0.4, g=1.0):
    k = kk(dur)
    x = np.sign(np.sin(2 * np.pi * rng.uniform(60, 400) * k)) * (rng.random(len(k)) > 0.3) * 0.5 + bp(noise(dur), 1000, 8000) * 0.5
    x *= (np.sin(2 * np.pi * 13 * k) > 0)
    st('glitch', fade(x, 0.002, 0.02), at, g)


def static(at, dur, g=1.0):
    k = kk(dur)
    x = bp(noise(dur), 500, 7000) * (0.6 + 0.4 * (rng.random(len(k)) > 0.97))
    st('static', fade(x, 0.02, 0.15), at, g)


def heart(a, b, bpm, g=1.0):
    tt = a
    while tt < b:
        k = kk(0.5)
        b1 = np.sin(2 * np.pi * 52 * k) * np.exp(-k * 22)
        b2 = np.roll(np.sin(2 * np.pi * 47 * k) * np.exp(-k * 26) * 0.7, int(0.18 * SR))
        st('heart', b1 + b2, tt, g)
        tt += 60 / bpm


def crash_glass(at, g=1.0, pan=0.0):
    thunk(at, 0.6 * g, 120, 'crash', pan)
    for _ in range(10):
        k = kk(0.15)
        st('crash', bp(noise(0.15), 2500, 9000) * np.exp(-k * rng.uniform(20, 50)), at + rng.uniform(0.0, 0.35), g * rng.uniform(0.3, 0.8), pan + rng.uniform(-0.2, 0.2))


def flare(at, g=1.0):
    k = kk(0.9)
    x = lp(noise(0.9), 600) * np.exp(-k * 4) * np.clip(k / 0.04, 0, 1) + np.sin(2 * np.pi * 70 * k) * np.exp(-k * 6) * 0.6
    st('flare', x, at, g)


def blowout(at, g=1.0):
    k = kk(0.5)
    st('flare', bp(noise(0.5), 200, 2000) * np.exp(-k * 7) * 0.8, at, g)


def engine(at, dur, g=1.0, away=True):
    k = kk(dur)
    f = 38 + 6 * np.sin(2 * np.pi * 0.3 * k)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + lp(noise(dur), 300) * 0.6
    x = lp(x, 500)
    e = (1 - k / dur) ** 2 if away else (k / dur) ** 1.5
    st('truck', fade(x * e, 0.3, 0.3), at, g, 0.4 if away else -0.4)


def hum_on(at, dur=3.0, g=1.0):
    k = kk(dur)
    x = (np.sin(2 * np.pi * 60 * k) + 0.5 * np.sin(2 * np.pi * 120 * k) + 0.2 * np.sin(2 * np.pi * 180 * k)) * np.clip(k / 0.1, 0, 1) * np.exp(-k * 0.8)
    st('hum', x, at, g)


def buzz(at, dur=0.6, g=1.0):
    k = kk(dur)
    x = np.sign(np.sin(2 * np.pi * 120 * k)) * (rng.random(len(k)) > 0.5) * 0.4
    st('buzz', fade(bp(x, 200, 4000), 0.01, 0.1), at, g)


def birds(a, b, g=1.0):
    tt = a
    while tt < b:
        for j in range(rng.integers(2, 5)):
            k = kk(0.12)
            f = rng.uniform(2800, 4200) * (1 + 0.3 * np.sin(2 * np.pi * rng.uniform(15, 30) * k))
            st('birds', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * k / 0.12), tt + j * 0.14, g * rng.uniform(0.4, 1), rng.uniform(-0.7, 0.7))
        tt += rng.uniform(0.9, 2.2)


def tick(a, b, g=1.0, every=0.5):
    tt = a; i = 0
    while tt < b:
        k = kk(0.03)
        st('tick', bp(noise(0.03), 2000, 7000) * np.exp(-k * 220), tt, g * (1 if i % 2 else 0.7), 0.4)
        tt += every; i += 1


def card_hit(at, g=1.0):
    k = kk(2.5)
    x = np.sin(2 * np.pi * 44 * k) * np.exp(-k * 1.8) + sum(np.sin(2 * np.pi * f * k) for f in (220, 261.6, 311.1, 440)) * 0.16 * np.exp(-k * 2.2)
    st('card', x, at, g)


def swoosh(at, g=1.0):
    k = kk(0.5)
    st('whoosh', bp(noise(0.5), 600, 5000) * np.sin(np.pi * k / 0.5) ** 2, at, g * 0.6)


# ---- rain envelope: inside the cabin by default, louder in exterior shots / open doors, gone at Sam's house
tsec = np.arange(N, dtype=np.float32) / SR
RAIN_ENV = np.full(N, 0.6, np.float32)
def shape(env, a, b, v, r=0.6):
    w = np.clip(np.minimum((tsec - a + r) / r, (b + r - tsec) / r), 0, 1)
    np.maximum(env, v * w, out=env) if v > 0.6 else None
    return w
for a, b in ((0, Ee('co_black')), (E('next_day'), DUR)):
    w = np.clip(np.minimum((tsec - a + 0.3) / 0.3, (b + 0.3 - tsec) / 0.3), 0, 1)
    RAIN_ENV *= (1 - w)
for a, b, v in ((E('co_light'), Ee('co_light'), 1.2), (E('p1_ext'), Ee('p1_ext') - 0.5, 1.3), (E('backdoor'), E('slam_back') + 0.25, 1.15),
                (E('knock1'), Ee('knock1'), 0.8), (E('wait_rain'), Ee('wait_rain'), 0.9)):
    shape(RAIN_ENV, a, b, v)
# dead-silence moments: the rain drops right down
for a, b in ((E('tap') + 0.0, E('tap') + 1.3), (E('static'), Ee('static')), (E('silence6'), Ee('silence6')), (E('peek') + 0.3, Ee('peek'))):
    w = np.clip(np.minimum((tsec - a + 0.4) / 0.4, (b + 0.4 - tsec) / 0.4), 0, 1)
    RAIN_ENV *= (1 - 0.7 * w)
rain_bed()

# ---------------- cold open ----------------
click(E('co_black') + 0.2, 0.3, 'drip')
drip(E('co_black') + 0.35, 1.0); drip(Se('P06@co') - 0.2, 0.8)
for i in range(4):
    knock(E('co_door') + i * 0.16, 1.0, 0.0, 1.0)
rattle(E('co_door'), Se('S13@co') - E('co_door'), 0.8)
water_trickle(E('co_closet') - 0.1, 2.0 + (Se('P15@co') - E('co_closet')), 0.7)
lightning(E('co_light') + 0.15, 1.0, 0.1)
flare(E('co_lantern') + 0.05, 1.0)
whoosh(E('title') + 0.02, 0.9, 1.0)
boom(E('title') + 0.02, 1.0, 3.4)
swoosh(E('part1'), 1.0); boom(E('part1') + 0.1, 0.5, 2.0)

# ---------------- part 1 ----------------
lightning(E('p1_ext') + 0.9, 0.7)
thunder(E('p1_ext') + 0.1, 0.4, 3.0)
# Uncle Ray jingles his keys, then the door shuts, truck pulls away, last lamp dies, flashlights click on
for j in range(4):
    k_ = kk(0.4)
    st('jingle', sum(np.sin(2 * np.pi * f * k_ + rng.uniform(0, 6)) * np.exp(-k_ * rng.uniform(9, 14)) for f in (3150, 4210, 5320)) * 0.3, S('R02') + 2.6 + j * 0.12, 0.7, 0.2)
door_slam(E('door_shut') + 0.15, 1.0, -0.3)
engine(E('door_shut') + 0.5, 4.0, 1.0, True)
lightning(E('door_shut') + 1.3, 0.6)
buzz(E('door_shut') + 2.0, 0.5, 1.0); click(E('door_shut') + 2.45, 0.9)
for j, dt in enumerate((2.85, 3.05, 3.3)):
    click(E('door_shut') + dt, 0.9, 'click', 3400, -0.4 + j * 0.4)
lightning(E('pip_flash') + 0.1, 1.0, 0.35)
heart(S('S03') - 0.8, Se('B02'), 72, 0.8)
for k_ in np.arange(E('cup_ear') + 0.4, Se('S02'), 0.9):
    drip(k_, 0.8, -0.1)
thunder(E('thunder1') + 0.05, 0.8, 4.5)
for j in range(5):
    whoosh(E('swing') + 0.15 + j * 0.06, 0.25, 0.25, False, -0.5 + j * 0.25)
wind(E('blowout') - 0.2, 2.4, 1.0, -0.4)
door_slam(E('blowout') + 0.05, 0.9, -0.6)
blowout(E('blowout') + 0.12, 1.0)
match(E('relight') + 0.5, 1.0)
flare(E('relight') + 0.75, 0.5)
card_hit(E('choice1')); tick(E('choice1') + 0.6, Ee('choice1') - 0.2, 0.8)
swoosh(E('chose1')); swoosh(E('part2')); boom(E('part2') + 0.1, 0.5, 2.0)

# ---------------- part 2 ----------------
steps(E('reline') + 0.1, Ee('reline') - 0.2, 0.32, 0.7, 0, False, 3)
heart(S('T07') - 0.8, Se('S08'), 82, 0.85)
lightning(E('closet_swing') + 0.05, 0.8)
wind(E('closet_swing') - 0.3, 2.0, 0.8, 0.5)
creak(E('closet_swing') + 0.1, 1.4, 1.0, 380, 0.5)
thunk(E('closet_swing') + 1.45, 0.6, 70, 'door', 0.5)
steps(S('P11') + 0.9, Ee('pip_leaves') + 1.5, 0.42, 0.7, 0.6, True)
for dt in np.arange(0.3, 2.2, 0.55):
    drip(E('pip_leaves') + dt, 0.6, 0.7)
for i, dt in enumerate((0.55, 0.95, 1.35)):
    knock(E('knock1') + dt, 1.0, -0.3, 1.0)
heart(E('knock1'), Se('J10'), 88, 0.9)
steps(E('creep') + 0.2, Ee('creep') - 0.3, 0.62, 0.55, -0.3)
rattle(E('rattle') + 0.05, 1.3, 1.0, -0.3)
for dt in np.arange(1.0, 2.5, 0.2):
    knock(E('rattle') + dt, 1.1, -0.3, 1.0)
for dt in (1.4, 2.1, 2.8):
    tap_glass(E('tap') + dt, 1.0, 0.5)
card_hit(E('choice2')); tick(E('choice2') + 0.6, Ee('choice2') - 0.2, 0.8)
swoosh(E('chose2')); swoosh(E('part3')); boom(E('part3') + 0.1, 0.5, 2.0)

# ---------------- part 3 ----------------
steps(E('pip_return') + 0.2, Ee('pip_return'), 0.45, 0.7, 0.4, True)
for dt in np.arange(0.2, 3.0, 0.5):
    drip(E('pip_return') + dt, 0.7, 0.3)
thunk(E('backdoor') + 0.2, 0.5, 200, 'door', 0.0)  # flashlight dips to the floor
wind(E('backdoor') + 1.2, 3.2, 1.0, 0.6)
for dt in (1.8, 2.9, 3.9):
    thunk(E('backdoor') + dt, 0.7, 80, 'slam', 0.6)   # the open back door bangs in the wind
lightning(E('backdoor') + 2.6, 0.5)
door_slam(E('slam_back') + 0.15, 1.0, 0.5); latch(E('slam_back') + 0.5, 1.0, 0.5)
thunk(E('slam_back') + 1.05, 1.3, 55, 'thud', 0.5)
scrape(E('slam_back') + 1.6, 1.7, 1.0, 0.5)
heart(E('slam_back') + 1.0, Se('S18'), 96, 0.9)
clap(S('P13') - 0.45); clap(S('P13') - 0.2)
lightning(E('hands') + 1.05, 0.9, 0.5)
heart(E('hands'), Se('M12'), 92, 0.8)
lightning(E('flash2') + 0.1, 0.7)
card_hit(E('choice3')); tick(E('choice3') + 0.6, Ee('choice3') - 0.2, 0.8)
swoosh(E('chose3')); swoosh(E('part4')); boom(E('part4') + 0.1, 0.5, 2.0)

# ---------------- part 4 ----------------
creak(E('closet_shut') + 0.05, 0.6, 0.7, 520)
thunk(E('closet_shut') + 0.6, 0.8, 90, 'door'); latch(E('closet_shut') + 0.65, 1.0)
scrape(S('S21') + 0.4, 1.6, 0.5)
buzz(E('phone_flicker') + 0.1, 0.4, 0.7); click(E('phone_flicker') + 0.05, 0.6); click(Ee('phone_flicker') - 0.1, 0.6)
water_trickle(E('water') + 0.1, 3.8, 1.0)
thunk(E('water') + 2.6, 0.7, 120, 'thud')  # Sam jerks back against the wall
heart(E('closet_shut'), Se('S24'), 96, 0.9)
for dt in np.arange(0.2, 2.8, 0.75):
    st('whisper', bp(noise(0.55), 1500, 6000) * np.sin(np.pi * kk(0.55) / 0.55) ** 2, E('muffled_chain') + dt, 1.0, -0.2 + dt * 0.1)
for dt in np.arange(0.3, 2.4, 0.13):
    knock(Se('S24') - 2.0 + dt, 1.0, 0.0, 1.2) if dt < 2.1 else None
latch(E('door_open') + 0.05, 1.0); creak(E('door_open') + 0.1, 0.9, 0.8, 450)
rattle(E('door_open') + 0.2, 1.6, 0.6, 0.3)   # Milo's phone spinning on the floorboards
glitch(E('video') + 0.1, 0.3, 0.8)
static(E('video') + 0.1, Ee('video_splash') - E('video') - 0.2, 0.35)
splash(E('video_splash') + 0.9, 1.0, 1.4)
rattle(E('video_splash') + 1.5, 1.0, 0.6)
glitch(E('video_splash') + 3.0, 0.4, 1.0)
lightning(E('window_scare') + 0.2, 1.0, 0.25)
heart(E('video'), Ee('window_scare'), 104, 0.9)
card_hit(E('choice4')); tick(E('choice4') + 0.6, Ee('choice4') - 0.2, 0.8)
swoosh(E('chose4')); swoosh(E('part5')); boom(E('part5') + 0.1, 0.5, 2.0)

# ---------------- part 5 ----------------
for j in range(2):   # ringback tone
    k_ = kk(0.9)
    st('phone', (np.sin(2 * np.pi * 440 * k_) + np.sin(2 * np.pi * 480 * k_)) * 0.3, E('dial') + 0.2 + j * 1.2, 0.8, 0.2)
static(E('static') + 0.1, 2.3, 0.6)
static(Se('R07') - 0.3, 0.5, 0.9)
click(E('phone_dies') + 0.25, 1.0, 'click', 1200)
heart(E('static'), Se('R07'), 100, 0.8)
flare(E('lantern_grows') + 0.2, 0.6)
blowout(E('chase_out') + 0.05, 1.0)
lightning(E('chase_f1') + 0.05, 0.9, 0.3); lightning(E('chase_f2') + 0.05, 0.9, 0.3)
for j, dt in enumerate((0.0, 0.35, 0.75, 1.1)):
    crash_glass(E('chase_crash') + dt, 0.9, -0.5 + j * 0.3)
for dt, pan in ((0.2, 0.7), (0.6, -0.7), (1.0, 0.2)):
    door_slam(E('chase_crash') + dt + 0.1, 0.8, pan)
glitch(E('chase_crash') + 0.5, 0.5, 0.7)
lightning(E('chase_f3') + 0.05, 1.0, 0.2)
heart(E('chase_out'), Se('P21'), 118, 1.0)
steps(E('hide') + 0.1, E('hide') + 1.6, 0.18, 0.8, 0, False, 4)
cs = E('count_steps')
for j, dt in enumerate(np.arange(0.2, Se('P20') - cs, 0.9)):
    step(cs + dt, 0.3 + 0.7 * min(1, dt / (Se('P20') - cs)), 0.6 - 0.6 * dt / (Se('P20') - cs), True)
    drip(cs + dt + 0.3, 0.4)
lightning(E('peek') + 1.5, 0.6)
flare(E('flare') + 0.02, 1.2)
card_hit(E('choice5')); tick(E('choice5') + 0.6, Ee('choice5') - 0.2, 0.8)
swoosh(E('chose5')); swoosh(E('part6')); boom(E('part6') + 0.1, 0.5, 2.0)

# ---------------- part 6 ----------------
water_trickle(E('water_rise'), Se('P27') - E('water_rise'), 0.8)
heart(S('S38') - 0.8, Se('P27'), 118, 1.0)
buzz(E('flicker') + 0.2, 1.0, 0.5)
splash(E('burst') + 0.9, 1.3, 1.6)
boom(E('burst') + 0.9, 1.0, 3.0)
FLASH.append((round(E('burst') + 0.9, 3), 1.0))
hum_on(E('burst') + 1.6, 2.6, 1.0)
splash(E('bath_run') + 0.2, 0.8, 1.0, 0.7)
steps(E('bath_run') + 0.6, Ee('bath_run'), 0.21, 1.0, 0.5, False, 4)
bubbles(E('tub'), Ee('throw') + 0.5, 1.0, 12)
splash(E('tub') + 1.1, 0.9, 0.8)
splash(E('tug') + 0.6, 0.8, 0.9); splash(E('tug') + 1.6, 1.0, 1.0)
heart(E('tub'), Ee('throw'), 124, 0.9)
splash(E('throw') + 0.8, 1.0, 1.0)
hiss(E('throw') + 0.85, 2.2, 1.0)
# a little girl's scream far away: Pip's own scream pushed into the distance
sx = clip('P27') * SRC_G['PIP']
sx = sx[int(len(sx) * 0.72):]
st('scream', ffx(sx, FX['scream_far']), E('throw') + 1.2, 1.0, 0.3)
splash(E('burst_out') + 0.05, 1.2, 1.2)
engine(E('headlights') + 0.0, 2.0, 1.0, False)
door_slam(E('headlights') + 2.3, 0.6, -0.5)
steps(E('headlights') + 2.6, Ee('headlights') + 0.4, 0.24, 1.0, -0.4)
for dt in np.arange(0.4, 3.0, 0.7):
    drip(E('footprints') + dt, 0.5, 0.4)
creak(E('footprints') + 2.2, 1.0, 0.5, 360, 0.6)
whoosh(E('next_day') + 0.1, 0.8, 0.8, False)
birds(E('next_day') + 0.6, DUR, 1.0)
latch(E('next_day') + 1.6, 0.7); creak(E('next_day') + 1.7, 0.8, 0.5, 600)
steps(E('pip_steps') + 0.2, E('pip_steps') + 1.4, 0.45, 0.6, 0.3, True)
drip(E('pip_steps') + 1.6, 0.8)
boom(Se('P28') + 0.15, 0.8, 3.2)
card_hit(E('end_card') + 0.1, 0.7)

# ambient distant thunder (weak flashes through the windows) wherever nothing else happens
busy = sorted([f[0] for f in FLASH])
tt = 6.0
while tt < E('next_day') - 8:
    if all(abs(tt - b) > 9 for b in busy) and not any(E(f'choice{i}') - 1 < tt < E(f'part{i + 1}') + 3 for i in range(1, 6)) \
            and not (E('closet_shut') < tt < E('door_open')) and not (E('co_black') <= tt < E('p1_ext')):
        lightning(tt, 0.25)
        busy.append(tt)
    tt += rng.uniform(14, 24)
for t0, a in list(FLASH):
    pass

# ------------------------------------------------------------------------------------------------------------------
# score: a cold minor drone that swells in the danger windows, Pip's music-box motif, a low pulse in the chase
DANGER = [(E('co_black'), Ee('title')), (S('S03') - 1, Ee('relight')), (S('T07') - 1, Se('S08')), (E('knock1'), Se('J10')),
          (E('backdoor'), Se('S18')), (E('hands'), Se('M13')), (E('closet_shut'), Se('S24')), (E('video'), Ee('window_scare')),
          (E('static'), Ee('phone_dies')), (E('lantern_grows'), Se('P21')), (S('S38') - 1, Ee('burst')), (E('tub'), Ee('throw')),
          (E('footprints'), Se('R11')), (E('pip_steps'), Se('P28') + 2)]
bed = np.zeros(N, np.float32)
chunk = SR * 20
for i0 in range(0, N, chunk):
    k_ = np.arange(i0, min(N, i0 + chunk)) / SR
    d = sum(np.sin(2 * np.pi * f * k_ + p_) * a_ for f, p_, a_ in ((55, 0, 1), (55.35, 1, 0.7), (82.4, 2, 0.5), (110.3, 3, 0.25), (130.8, 4, 0.2), (164.8, 5, 0.08)))
    d *= 0.75 + 0.25 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * k_)) ** 2
    bed[i0:i0 + len(k_)] = d / 2.7
sw = np.full(N, 0.3, np.float32)
for a, b in DANGER:
    w = np.clip(np.minimum((tsec - a + 1.2) / 1.2, (b + 1.0 - tsec) / 1.0), 0, 1)
    np.maximum(sw, 0.3 + 0.7 * w, out=sw)
sw *= np.clip(tsec / 1.0, 0, 1) * np.clip((DUR - tsec) / 2.0, 0, 1)
# warmer, quieter at Sam's house until Pip steps out
w = np.clip((tsec - E('next_day')) / 0.8, 0, 1) * (1 - np.clip((tsec - E('pip_steps')) / 0.6, 0, 1))
sw *= (1 - 0.8 * w)
# duck 3 dB under any voice
venv = np.convolve(np.abs(voice).astype(np.float32), np.ones(SR // 20, np.float32) / (SR // 20), mode='same')
duck = 1 - 0.3 * np.clip(venv / (np.percentile(venv[venv > 1e-4], 60) + 1e-9), 0, 1)
st('bed', (bed * sw * duck).astype(np.float32), 0, 1.0, -0.15)
st('bed', np.roll(bed * sw * duck, 960).astype(np.float32), 0, 1.0, 0.15)
del bed, sw, venv, duck

# Pip's motif: a slightly out-of-tune music box (an original little tune in A minor)
MOTIF = [(76, .45), (72, .45), (69, .9), (71, .45), (72, .45), (71, .45), (68, .9), (69, 1.2)]
def musicbox(at, g=1.0, detune=0.0, slow=1.0):
    x0 = at
    for m, d in MOTIF:
        f = 440 * 2 ** ((m - 69) / 12) * (1 + detune * rng.uniform(-1, 1))
        k_ = kk(1.6)
        tone = (np.sin(2 * np.pi * f * k_) + 0.3 * np.sin(2 * np.pi * 2.0 * f * k_) + 0.12 * np.sin(2 * np.pi * 3.01 * f * k_)) * np.exp(-k_ * 2.6)
        st('musicbox', tone, x0, g, -0.1)
        x0 += d * slow
for at, g, dt, sl in ((E('co_lantern') - 1.0, 0.8, 0.012, 1.0), (E('pip_flash') + 0.3, 1.0, 0.006, 1.0), (E('relight') + 0.9, 0.8, 0.01, 1.0),
                      (E('pip_leaves') + 0.1, 0.6, 0.012, 1.15), (E('turn_rug') + 0.1, 0.7, 0.014, 1.0), (E('lantern_grows') + 0.1, 0.9, 0.018, 1.1),
                      (E('truck') + 0.2, 0.5, 0.0, 1.3), (E('pip_steps') + 0.1, 1.0, 0.02, 1.1), (E('end_card') + 0.5, 0.8, 0.01, 1.0)):
    musicbox(at, g, dt, sl)
# chase / tug pulse: low eighth-notes
def pulse(a, b, bpm=132, g=1.0):
    tt_ = a; i = 0
    while tt_ < b:
        k_ = kk(0.25)
        f = 55 if (i // 8) % 2 == 0 else 58.27
        st('pulse', (np.sin(2 * np.pi * f * k_) + 0.4 * np.sin(2 * np.pi * 2 * f * k_)) * np.exp(-k_ * 10) * (1.0 if i % 2 == 0 else 0.6), tt_, g)
        tt_ += 30 / bpm; i += 1
pulse(E('chase_out'), Ee('chase_f3') + 1.0, 132)
pulse(E('tug'), Ee('throw') - 1.2, 140)
pulse(E('bath_run'), E('tub') + 0.4, 140, 0.8)

# ------------------------------------------------------------------------------------------------------------------
# mix: each SFX category levelled against the speech (loudest 100 ms vs the speech RMS)
TARGET = {'rain': -17, 'wind': -12, 'thunder': -3, 'door': -5, 'slam': -2, 'click': -12, 'creak': -9, 'knock': -2, 'rattle': -6,
          'tap': -6, 'drip': -13, 'steps': -13, 'wetsteps': -9, 'scrape': -7, 'clap': -9, 'match': -8, 'whoosh': -9, 'boom': -2,
          'splash': -3, 'bubble': -11, 'water': -13, 'hiss': -7, 'glitch': -9, 'static': -12, 'heart': -9, 'crash': -3, 'flare': -7,
          'truck': -10, 'hum': -14, 'buzz': -15, 'birds': -16, 'tick': -14, 'card': -3, 'bed': -15, 'musicbox': -11, 'pulse': -11,
          'thud': -1, 'jingle': -13, 'whisper': -12, 'phone': -10, 'scream': -6}
# the voices on top: every SFX and the score 4 dB down, and no hit closer than 8 dB to the speech
SFX_TRIM, SFX_CAP = 4, -8
voice = voice / np.abs(voice).max() * 0.7
w10 = SR // 10
blocks = voice[:len(voice) // w10 * w10].reshape(-1, w10)
br = np.sqrt(np.mean(blocks ** 2, axis=1))
sp_db = 20 * np.log10(np.sqrt(np.mean(br[br > 0.02] ** 2)))
Lc = np.zeros(N, np.float32); Rc = np.zeros(N, np.float32)
for name, evs in CATS.items():
    m = np.zeros(N, np.float32)
    lo, hi = N, 0
    for i0, x, gl, gr in evs:
        n = min(len(x), N - i0)
        m[i0:i0 + n] += x[:n] * (gl + gr) / 2
        lo = min(lo, i0); hi = max(hi, i0 + n)
    seg = m[lo:hi]
    nb = len(seg) // (w10 // 2) - 1
    loud = max(20 * np.log10(np.sqrt(np.mean(seg[j * (w10 // 2):j * (w10 // 2) + w10] ** 2)) + 1e-12) for j in range(max(1, nb)))
    tgt = min(TARGET.get(name, -10) - SFX_TRIM, SFX_CAP)
    g = 10 ** ((sp_db + tgt - loud) / 20)
    for i0, x, gl, gr in evs:
        n = min(len(x), N - i0)
        Lc[i0:i0 + n] += x[:n] * gl * g
        Rc[i0:i0 + n] += x[:n] * gr * g
    print(f'sfx {name:9s} {len(evs):4d} {loud - sp_db:+6.1f} dB -> {tgt:+d} dB')
    del m
n_out = int(DUR * SR)
mix = np.stack([voice[:n_out] + Lc[:n_out], voice[:n_out] + Rc[:n_out]], 1)
mix /= max(1.0, np.abs(mix).max() / 0.95)
raw = 'build_tel_mix_raw.wav'
with wave.open(raw, 'wb') as wv:
    wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
    wv.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
m_ = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
js = json.loads(m_[m_.rindex('{'):m_.rindex('}') + 1])
af = f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ar', str(SR), 'public/tel_mix.wav'], check=True)

FLASH.append((313.45, 0.45))  # a silent flash added for Part 3 (it was patched into the plan by hand)
FLASH.sort()
json.dump({'dur': DUR, 'frames': round(DUR * 30), 'fps': 30, 'envHz': HZ, 'lines': lines_out,
           'events': [{'k': k, 's': round(a, 3), 'e': round(b, 3)} for k, (a, b) in ev.items()],
           'flashes': [{'t': t0, 'a': a} for t0, a in FLASH]}, open('src/tel/plan_tel.json', 'w'))

# subtitles (ship as an SRT; no burned-in captions in the long form)
def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}'
srt = []
for i, l in enumerate(lines_out):
    who = {'off': {'muffled': "SAM'S VOICE" if l['spk'] == 'SAM' else l['spk'], 'phone': 'UNCLE RAY (phone)'}.get(l['fx'], l['spk'])}.get(l['kind'], l['spk'])
    if l['id'] == 'T01@pipvoice': who = "PIP (in Tessa's voice)"
    srt.append(f"{i + 1}\n{ts(l['s'])} --> {ts(l['e'])}\n{who}: {l['text']}\n")
os.makedirs('out', exist_ok=True)
open('out/Telephone.srt', 'w').write('\n'.join(srt))
print('lines', len(lines_out), 'events', len(ev), 'flashes', len(FLASH))
for k, (a, b) in ev.items():
    if k.startswith(('part', 'choice', 'title', 'end')):
        print(f'  {k:10s} {a:7.2f}  ({int(a // 60)}:{a % 60:04.1f})')
