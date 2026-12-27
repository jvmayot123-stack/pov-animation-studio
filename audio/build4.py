# Part 4 "Eyes Shut": cut the six ElevenLabs v4 files into lines, lay them on the timeline, build lip-sync
# envelopes from the real audio, synthesize the SFX + music bed, mix, loudness-normalize, write plan4.json.
# Run from the project root:  python3 audio/build4.py
import json, math, subprocess, sys
import numpy as np

SR = 48000
HZ = 60
VO = 'vo_src/p4'
rng = np.random.default_rng(4)


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


SRC = {k: load(f'{VO}/{k}.mp3') for k in ['LEO', 'MIA', 'OWEN', 'AVA', 'STILLWELL', 'JAYDEN']}

# whisper word times (source-file seconds), with fixes where a reaction sound sat in front of a word
W = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'audio/words4.json'))

# id, speaker, clip start/end in the source file, caption words (script spelling) with source times
def words_from(spk, i0, i1, script, fix=None):
    ws = W[spk][i0:i1]
    toks = script.split()
    out = []
    j = 0
    extra = len(toks) - len(ws)  # whisper wrote some numbers as digits ("300" = "three hundred")
    for w in ws:
        if extra > 0 and w['w'].strip('.,!?').isdigit() and len(w['w'].strip('.,!?')) >= 3:
            mid = (w['s'] + w['e']) / 2
            out.append([toks[j], w['s'], mid]); out.append([toks[j + 1], mid, w['e']]); j += 2; extra -= 1
        else:
            out.append([toks[j], w['s'], w['e']]); j += 1
    assert j == len(toks), (spk, script)
    for k, (s, e) in (fix or {}).items():
        out[k][1] = s; out[k][2] = e
    return out


LINES = [
    # id, spk, clip s, clip e, words
    ('L4-01', 'LEO', 0.10, 5.56, words_from('LEO', 0, 10, "Everybody shut your eyes. Whatever you hear... DON'T open them.")),
    ('M4-01', 'MIA', 0.08, 4.62, words_from('MIA', 0, 12, "Leo, there's three hundred kids out here! We can't tell all of them!")),
    ('L4-02', 'LEO', 5.76, 9.20, words_from('LEO', 10, 19, "Then we save who we can. Hold hands. NOW!")),
    ('G-LEO', 'LEO', 17.92, 18.28, []),
    ('G-MIA', 'MIA', 7.98, 8.30, []),
    ('G-AVA', 'AVA', 6.72, 7.08, []),
    ('G-OWEN', 'OWEN', 9.94, 10.34, []),
    ('S4-01', 'STILLWELL', 2.42, 7.30, words_from('STILLWELL', 3, 11, "Four little ducklings... crossing with their eyes closed.", {3: (5.30, 5.76)})),
    ('S4-HUM', 'STILLWELL', 0.06, 1.86, [['Mmm-mmm-mmm...', 0.10, 1.52]]),
    ('S4-02', 'STILLWELL', 7.48, 9.62, [['Tsk-tsk-tsk...', 7.53, 7.97], ["That's", 8.35, 8.62], ['cheating,', 8.64, 8.98], ['dear.', 9.06, 9.55]]),
    ('A4-01', 'AVA', 0.15, 3.15, words_from('AVA', 0, 5, "Her breath... is so cold...", {2: (1.80, 1.92)})),
    ('J4-01', 'JAYDEN', 0.14, 3.42, words_from('JAYDEN', 0, 5, "Leo...? You're standing on me...", {1: (1.72, 2.18)})),
    ('L4-03', 'LEO', 9.40, 13.55, words_from('LEO', 19, 29, "I'm sorry, Jayden... I'll come back for you. I promise.")),
    ('M4-02', 'MIA', 4.90, 7.80, words_from('MIA', 12, 16, "Leo... my hand's slipping...")),
    ('L4-04', 'LEO', 13.80, 17.80, words_from('LEO', 29, 37, "I've got you! Keep walking. Count the stripes.")),
    ('O4-01', 'OWEN', 0.20, 2.80, words_from('OWEN', 0, 2, "Twenty-nine... thirty...", {0: (0.25, 1.40)})),
    ('S4-03', 'STILLWELL', 10.00, 14.80, words_from('STILLWELL', 14, 21, "Thirty-one stripes... and room for four more.", {2: (12.71, 13.16)})),
    ('O4-AH', 'OWEN', 2.92, 3.56, [['AAH!', 2.98, 3.48]]),
    ('O4-02', 'OWEN', 3.56, 9.94, words_from('OWEN', 3, 12, "My inhaler! I dropped my inhaler! I... can't... breathe!", {0: (3.90, 4.68), 6: (8.17, 8.62)})),
    ('A4-02', 'AVA', 3.45, 6.70, words_from('AVA', 5, 11, "Don't open your eyes, Owen! DON'T!")),
    ('S4-04', 'STILLWELL', 15.14, 19.52, words_from('STILLWELL', 21, 32, "Here it is, sweetie. Just open your eyes... and take it.", {8: (18.43, 18.62)})),
]
CLIP = {l[0]: l for l in LINES}

# ---------------- timeline: same story order and spacing as the scenes were built on ----------------
place = {}
ev = {}
t = 0.15
def put(i, at):
    place[i] = at
    return at + (CLIP[i][3] - CLIP[i][2])
t = put('L4-01', t)
t = put('M4-01', t + 0.12)
t = put('L4-02', t + 0.12)
ev['tweet'] = (t + 0.08, t + 0.08 + 1.9)
for k, (gid, dt) in enumerate([('G-LEO', 0.30), ('G-MIA', 0.38), ('G-AVA', 0.46), ('G-OWEN', 0.55)]):
    place[gid] = ev['tweet'][0] + dt
ev['freeze'] = (ev['tweet'][1] + 0.08, ev['tweet'][1] + 0.08 + 3.0)
t = put('S4-01', ev['freeze'][1] + 0.1)
hum_len = CLIP['S4-HUM'][3] - CLIP['S4-HUM'][2]
ev['hum'] = (t + 0.08, t + 0.08 + max(2.8, hum_len + 0.9))
place['S4-HUM'] = ev['hum'][0] + 0.25
t = put('S4-02', ev['hum'][1] + 0.3)
t = put('A4-01', t + 0.3)
ev['knock'] = (t + 0.08, t + 0.08 + 1.7)
t = put('J4-01', ev['knock'][1] + 0.25)
t = put('L4-03', t + 0.45)
t = put('M4-02', t + 0.3)
t = put('L4-04', t + 0.3)
t = put('O4-01', t + 0.3)
t = put('S4-03', t + 0.45)
ev['fall'] = (t + 0.08, t + 0.08 + 1.9)
place['O4-AH'] = ev['fall'][0] + 0.02
t = put('O4-02', ev['fall'][1] + 0.1)
t = put('A4-02', t + 0.16)
ev['kneel'] = (t + 0.08, t + 0.08 + 2.9)
t = put('S4-04', ev['kneel'][1] + 0.3)
ev['flutter'] = (t + 0.08, t + 0.08 + 2.4)
ev['card'] = (ev['flutter'][1] + 0.15, ev['flutter'][1] + 0.15 + 5.0)
DUR = round(ev['card'][1] + 0.2, 2)
N = int(DUR * SR) + SR

# ---------------- voice track + lip envelopes ----------------
def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

GAIN = {'LEO': 1.0, 'MIA': 1.0, 'OWEN': 1.0, 'AVA': 1.0, 'STILLWELL': 0.95, 'JAYDEN': 0.8}
voice = np.zeros(N)
lines_out = []
ref_db = {}
for spk, x in SRC.items():
    b = band(x, 250, 3800)
    h = SR // HZ
    r = np.array([np.sqrt(np.mean(b[i * h:(i + 1) * h] ** 2) + 1e-12) for i in range(len(b) // h)])
    ref_db[spk] = 20 * np.log10(np.percentile(r, 97))
for lid, spk, cs, ce, ws in LINES:
    x = SRC[spk][int(cs * SR):int(ce * SR)].copy()
    fade = int(0.012 * SR)
    x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    at = place[lid]
    i0 = int(at * SR)
    voice[i0:i0 + len(x)] += x * GAIN[spk]
    # mouth, per syllable: vowel-band loudness per 1/60 s measured against the local peak (+-0.12 s), so
    # the jaw opens on every syllable and closes in the dips between them; quiet stretches stay shut.
    # fast open, quick close, like a real jaw
    b = band(x, 300, 2600)
    h = SR // HZ
    n = len(b) // h + 1
    r = np.array([np.sqrt(np.mean(b[i * h:(i + 1) * h] ** 2) + 1e-12) if i * h < len(b) else 1e-6 for i in range(n)])
    db = 20 * np.log10(r) - ref_db[spk]
    db = np.convolve(db, np.ones(2) / 2, mode='same')
    W = 7
    lm = np.array([db[max(0, i - W):i + W + 1].max() for i in range(n)])
    syl = np.clip((db - lm + 11) / 11, 0, 1)
    gate = np.clip((lm + 44) / 10, 0, 1) * np.clip((db + 50) / 10, 0, 1)
    o = (syl * gate) ** 0.8
    env = np.zeros(n)
    v = 0.0
    for i in range(n):
        v = v + (o[i] - v) * (0.7 if o[i] > v else 0.5)
        env[i] = v
    lo_b = band(x, 250, 1000); hi_b = band(x, 1800, 5000)
    shp = np.zeros(n)
    for i in range(n):
        a = np.mean(lo_b[i * h:(i + 1) * h] ** 2) + 1e-12 if i * h < len(x) else 1e-12
        b2 = np.mean(hi_b[i * h:(i + 1) * h] ** 2) + 1e-12 if i * h < len(x) else 1e-12
        shp[i] = 10 * np.log10(b2 / a)
    shp = np.clip((shp + 22) / 22, 0, 1)
    sm = np.zeros(n); v = 0.5
    for i in range(n):
        v = v + (shp[i] - v) * 0.35 if env[i] > 0.05 else v + (0.5 - v) * 0.1
        sm[i] = v
    words = [{'w': w, 's': round(at + s - cs, 3), 'e': round(at + e - cs, 3)} for w, s, e in ws]
    lines_out.append({'id': lid, 'spk': spk, 's': round(at, 3), 'e': round(at + ce - cs, 3), 'words': words, 'env': [round(float(e), 3) for e in env], 'shp': [round(float(e), 2) for e in sm]})
lines_out.sort(key=lambda l: l['s'])

# ---------------- SFX + music (all synthesized) ----------------
tt = np.arange(N) / SR
def env_ad(n, a, d):
    e = np.ones(n)
    na = max(1, int(a * SR)); nd = max(1, int(d * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nd:] *= np.linspace(1, 0, nd)
    return e
def add(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    x = x[:len(buf) - i]
    buf[i:i + len(x)] += x * g
def lpf(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))
def hpf(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (fc / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X, len(x))
def bpf(x, lo, hi):
    return hpf(lpf(x, hi), lo)
def noise(sec):
    return rng.standard_normal(int(sec * SR))

# every SFX goes into its own category buffer; each category is levelled against the speech at the end
CATS = {}
CUR = ['misc']
def st(x, at, g, pan=0.0):
    if CUR[0] not in CATS: CATS[CUR[0]] = (np.zeros(N), np.zeros(N))
    bl, br = CATS[CUR[0]]
    add(bl, x, at, g * math.cos((pan + 1) * math.pi / 4) * 1.414)
    add(br, x, at, g * math.sin((pan + 1) * math.pi / 4) * 1.414)
def cat(name): CUR[0] = name
# loudest 100 ms of each category, in dB relative to the speech RMS
TARGET = {'rain': -13, 'crowd': -12, 'whistle': -4, 'whoosh': -8, 'boom': -4, 'tick': -17, 'steps': -13, 'heels': -10, 'jingle': -12,
          'musicbox': -11, 'knock': -3, 'heart': -9, 'thud': -3, 'clatter': -8, 'skid': -13, 'flutter': -11, 'card': -3, 'bed': -14}

TW = ev['tweet'][0]; BLOW = TW + 0.1; FZ = ev['freeze'][0] + 0.75
# rain + crowd until the freeze, then dead silence (the whole world stops)
rain_len = FZ + 0.05
cat('rain')
for ch, pan in ((0, -0.9), (1, 0.9)):
    r = bpf(noise(rain_len), 900, 9000) * 0.05
    drops = np.zeros(int(rain_len * SR))
    for k in rng.integers(0, len(drops) - 2000, int(rain_len * 60)):
        drops[k:k + 400] += np.exp(-np.arange(400) / 60) * rng.uniform(0.05, 0.25) * np.sin(np.arange(400) * rng.uniform(0.3, 0.9))
    x = (r + drops * 0.25) * env_ad(len(r), 0.4, 0.06)
    st(x, 0, 0.55, pan)
babble = np.zeros(int(rain_len * SR))
for v in range(9):
    car = bpf(noise(rain_len), 300 + v * 40, 1400 + v * 90)
    am = 0.5 + 0.5 * np.sin(2 * math.pi * rng.uniform(2.5, 5.5) * np.arange(len(car)) / SR + rng.uniform(0, 6)) ** 2
    babble += car * am
babble /= np.abs(babble).max()
sw = np.clip((np.arange(len(babble)) / SR - (BLOW + 0.3)) / 0.8, 0, 1)  # crowd surges toward the sign
babble *= (0.05 + 0.07 * sw) * env_ad(len(babble), 1.0, 0.05)
cat('crowd'); st(babble, 0, 1.0, -0.2); st(np.roll(babble, 2400), 0, 1.0, 0.25)
# the whistle: a pea-whistle trill
wl = 0.95
k = np.arange(int(wl * SR)) / SR
trill = 0.55 + 0.45 * np.sign(np.sin(2 * math.pi * 26 * k))
f0 = 2950 + 60 * np.sin(2 * math.pi * 26 * k)
ph = 2 * math.pi * np.cumsum(f0) / SR
wh = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * trill * env_ad(len(k), 0.01, 0.12)
wh = wh + bpf(noise(wl), 2500, 4500) * 0.08
cat('whistle'); st(wh, BLOW, 0.20, 0.1)
# freeze: reverse whoosh into a deep boom
wl = 0.7
ws_ = bpf(noise(wl), 400, 6000) * np.linspace(0, 1, int(wl * SR)) ** 3
cat('whoosh'); st(ws_, FZ - wl, 0.22, -0.3); st(ws_[::-1][::-1], FZ - wl, 0.22, 0.3)
k = np.arange(int(2.6 * SR)) / SR
boom = (np.sin(2 * math.pi * (38 + 30 * np.exp(-k * 8)) * k) * np.exp(-k * 1.6) + lpf(noise(2.6), 140) * np.exp(-k * 3) * 0.5)
cat('boom'); st(boom, FZ, 0.55)
# ticking (time is frozen: ticks stop dead at the freeze)
tick = bpf(noise(0.03), 2000, 7000) * np.exp(-np.arange(int(0.03 * SR)) / 200)
cat('tick')
for i in range(int(FZ / 0.5)):
    st(tick, i * 0.5, 0.05 if i % 2 else 0.035, 0.5)

# chain footsteps: soft shuffling sneakers while the kids walk with their eyes shut
def step(g):
    n = int(0.12 * SR)
    return bpf(rng.standard_normal(n), 150, 2500) * np.exp(-np.arange(n) / (0.025 * SR)) * g
L1 = {l['id']: l for l in lines_out}
WALK0 = ev['freeze'][0] + 1.0
STOP1 = L1['S4-02']['s'] - 0.35; GO2 = L1['A4-01']['s'] + 0.15; STOP2 = ev['knock'][0] - 0.12
GO3 = next(w['s'] for w in L1['L4-04']['words'] if w['w'].lower().startswith('walking')) - 0.05
END3 = ev['fall'][0] - 0.48
cat('steps')
for a, b in ((WALK0, STOP1), (GO2, STOP2), (GO3, END3)):
    for kid in range(4):
        tt0 = a + kid * 0.16
        while tt0 < b + kid * 0.16:
            st(step(rng.uniform(0.6, 1.0)), tt0, 0.10, -0.4 + kid * 0.25)
            tt0 += 0.58 + rng.uniform(-0.03, 0.03)
# Mrs. Stillwell's heels: sharp clicks on the wet road
def heel():
    n = int(0.09 * SR); kk = np.arange(n) / SR
    return (np.sin(2 * math.pi * 1900 * kk) * 0.4 + bpf(rng.standard_normal(n), 2500, 9000)) * np.exp(-kk * 70)
for a, b in ((FZ + 0.6, L1['S4-01']['e'] - 0.2), (ev['hum'][1] + 0.1, L1['S4-02']['s'] - 0.1), (L1['L4-03']['s'], L1['M4-02']['e']), (L1['O4-02']['s'] + 1.0, ev['kneel'][0] + 0.3)):
    x0 = a
    while x0 < b:
        cat('heels'); st(heel(), x0, 0.12, 0.3)
        x0 += 0.55
# badge jingles when she shows the badges
def jingle():
    n = int(0.5 * SR); kk = np.arange(n) / SR; y = np.zeros(n)
    for f in (3150, 4210, 5320, 6650):
        y += np.sin(2 * math.pi * f * kk + rng.uniform(0, 6)) * np.exp(-kk * rng.uniform(8, 14))
    return y * 0.3
for dt in (0.0, 0.7, 1.6, 2.6):
    cat('jingle'); st(jingle(), L1['S4-03']['s'] + dt, 0.12, 0.2)
# hum: a music-box lullaby under her humming
mel = [(659, .35), (587, .35), (523, .7), (587, .35), (659, .35), (659, .7)]
x0 = ev['hum'][0] + 0.1
for f, d in mel:
    n = int(1.2 * SR); kk = np.arange(n) / SR
    tone = (np.sin(2 * math.pi * f * kk) + 0.3 * np.sin(2 * math.pi * 2 * f * kk) + 0.15 * np.sin(2 * math.pi * 3.01 * f * kk)) * np.exp(-kk * 3.2)
    cat('musicbox'); st(tone, x0, 0.05, -0.1)
    x0 += d
# Jayden's two knocks from under the paint (muffled thuds)
for dt in (0.25, 0.85):
    n = int(0.35 * SR); kk = np.arange(n) / SR
    kn = (np.sin(2 * math.pi * (95 + 60 * np.exp(-kk * 40)) * kk) + lpf(rng.standard_normal(n), 400) * 0.6) * np.exp(-kk * 14)
    cat('knock'); st(kn, ev['knock'][0] + dt, 0.55, -0.2)
# heartbeat in the danger windows
def beat():
    n = int(0.5 * SR); kk = np.arange(n) / SR
    b1 = np.sin(2 * math.pi * 52 * kk) * np.exp(-kk * 22)
    b2 = np.roll(np.sin(2 * math.pi * 47 * kk) * np.exp(-kk * 26) * 0.7, int(0.2 * SR))
    return b1 + b2
for a, b, bpm in ((L1['S4-02']['s'] - 0.6, L1['A4-01']['e'], 84), (L1['J4-01']['s'], L1['L4-03']['e'], 92), (L1['S4-03']['s'], ev['fall'][0], 104), (L1['S4-04']['s'], ev['flutter'][1], 118)):
    x0 = a
    while x0 < b:
        cat('heart'); st(beat(), x0, 0.30)
        x0 += 60 / bpm
# THUD (Owen hits the road), inhaler clatter + skid
n = int(0.6 * SR); kk = np.arange(n) / SR
thud = (np.sin(2 * math.pi * (60 + 50 * np.exp(-kk * 30)) * kk) + lpf(rng.standard_normal(n), 600) * 0.8) * np.exp(-kk * 9)
cat('thud'); st(thud, ev['fall'][0] + 0.32, 0.6)
for i, dt in enumerate((0.48, 0.62, 0.71, 0.78)):
    n = int(0.08 * SR); kk = np.arange(n) / SR
    cl = (np.sin(2 * math.pi * (1800 + 400 * i) * kk) * 0.5 + bpf(rng.standard_normal(n), 2000, 8000)) * np.exp(-kk * 60)
    cat('clatter'); st(cl, ev['fall'][0] + dt, 0.16 / (1 + i * 0.5), 0.35)
skid = bpf(noise(0.5), 1500, 6000) * np.linspace(1, 0, int(0.5 * SR)) ** 2
cat('skid'); st(skid, ev['fall'][0] + 0.82, 0.08, 0.4)
# eyelid flutter: a thin rising whine
fl = ev['flutter'][1] - ev['flutter'][0]
kk = np.arange(int(fl * SR)) / SR
f = 900 + 2400 * (kk / fl) ** 2
wn = np.sin(2 * math.pi * np.cumsum(f) / SR) * (0.4 + 0.6 * np.abs(np.sin(2 * math.pi * 7 * kk))) * np.linspace(0.2, 1, len(kk))
cat('flutter'); st(wn, ev['flutter'][0], 0.045)
# choice card: low hit + bright stab
n = int(2.5 * SR); kk = np.arange(n) / SR
hit = np.sin(2 * math.pi * 44 * kk) * np.exp(-kk * 1.8) + sum(np.sin(2 * math.pi * f * kk) for f in (220, 261.6, 329.6, 440)) * 0.18 * np.exp(-kk * 2.4)
cat('card'); st(hit, ev['card'][0], 0.45)

# drone bed: a cold minor drone that swells in the scary parts, ducked under the voices
kk = np.arange(N) / SR
drone = sum(np.sin(2 * math.pi * f * kk + p) * a for f, p, a in ((55, 0, 1), (55.4, 1, 0.7), (82.4, 2, 0.5), (110.3, 3, 0.25), (130.8, 4, 0.18)))
drone = drone / np.abs(drone).max()
pulse = (0.5 + 0.5 * np.sin(2 * math.pi * 0.5 * kk)) ** 4
sw = np.full(N, 0.35)
for a, b in ((ev['freeze'][0], ev['freeze'][1]), (L1['S4-02']['s'], L1['A4-01']['e']), (L1['S4-03']['s'], ev['fall'][1]), (L1['S4-04']['s'], ev['card'][0])):
    w = np.clip(np.minimum((kk - a + 0.8) / 0.8, (b + 0.8 - kk) / 0.8), 0, 1)
    sw = np.maximum(sw, 0.35 + 0.65 * w)
fade = np.clip(kk / 1.5, 0, 1) * np.clip((DUR - kk) / 1.2, 0, 1)
bed = drone * (0.75 + 0.25 * pulse) * sw * fade
# duck 3 dB under any voice
vabs = np.abs(voice)
win = SR // 20
venv = np.convolve(vabs, np.ones(win) / win, mode='same')
duck = 1 - 0.3 * np.clip(venv / (np.percentile(venv[venv > 1e-4], 60) + 1e-9), 0, 1)
bed *= duck
cat('bed'); st(bed, 0, 0.09, -0.15); st(np.roll(bed, 960), 0, 0.09, 0.15)

# ---------------- mix ----------------
vpk = np.abs(voice).max()
voice = voice / vpk * 0.7
w10 = SR // 10
act = [voice[i:i + w10] for i in range(0, len(voice) - w10, w10) if np.sqrt(np.mean(voice[i:i + w10] ** 2)) > 0.02]
sp_db = 20 * np.log10(np.sqrt(np.mean(np.concatenate(act) ** 2)))
L = np.zeros(N); R = np.zeros(N)
for name, (bl, br) in CATS.items():
    m = (bl + br) / 2
    nz = np.nonzero(np.abs(m) > 1e-7)[0]
    seg = m[nz[0]:nz[-1] + 1] if len(nz) else m
    loud = max(20 * np.log10(np.sqrt(np.mean(seg[i:i + w10] ** 2)) + 1e-12) for i in range(0, max(1, len(seg) - w10), w10 // 2))
    g = 10 ** ((sp_db + TARGET.get(name, -10) - loud) / 20)
    L += bl * g; R += br * g
    print(f'sfx {name:9s} {loud - sp_db:+6.1f} dB -> {TARGET.get(name, -10):+d} dB')
np.save('build_p4_sfx.npy', np.stack([L, R], 1)[:int(DUR * SR)].astype(np.float32)); np.save('build_p4_vo.npy', voice[:int(DUR * SR)].astype(np.float32))
mix = np.stack([voice + L, voice + R], 1)[:int(DUR * SR)]
mix /= max(1.0, np.abs(mix).max() / 0.95)
raw = 'build_p4_mix_raw.wav'
import wave
with wave.open(raw, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
# two-pass loudnorm to -14 LUFS / -1 dBTP
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
js = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
af = f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ar', str(SR), 'public/sign4_mix.wav'], check=True)

json.dump({'dur': DUR, 'frames': round(DUR * 30), 'fps': 30, 'envHz': HZ, 'lines': lines_out, 'events': [{'k': k, 's': round(a, 3), 'e': round(b, 3)} for k, (a, b) in ev.items()], 'provisional': False}, open('src/sign/plan4.json', 'w'))
print('dur', DUR, 'lines', len(lines_out))
for l in lines_out:
    print(f"{l['id']:7s} {l['spk']:9s} {l['s']:6.2f}-{l['e']:6.2f}  " + ' '.join(w['w'] for w in l['words']))
for k, (a, b) in ev.items():
    print(f'event {k:8s} {a:6.2f}-{b:6.2f}')
