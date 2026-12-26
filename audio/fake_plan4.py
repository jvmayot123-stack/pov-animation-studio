# Temporary Part 4 timeline from the old render's timings, so scenes can be built before the voices arrive.
import json, math, re
LINES = [
 ("L4-01","LEO",0.15,4.22,"Everybody shut your eyes. Whatever you hear... DON'T open them.",{"DON'T":3.07}),
 ("M4-01","MIA",4.38,8.82,"Leo, there's three hundred kids out here! We can't tell all of them!",{"three":5.39,"We":7.23}),
 ("L4-02","LEO",8.98,11.97,"Then we save who we can. Hold hands. Now.",{"Hold":10.55,"Now.":11.41}),
 ("S4-01","STILLWELL",17.13,21.60,"Four little ducklings... crossing with their eyes closed.",{}),
 ("S4-02","STILLWELL",24.83,26.36,"That's cheating, dear.",{}),
 ("A4-01","AVA",26.66,28.88,"Her breath is so cold...",{}),
 ("J4-01","JAYDEN",30.91,33.54,"Leo...? You're standing on me...",{}),
 ("L4-03","LEO",34.04,37.57,"I'm sorry, Jayden. I'll come back for you. I promise.",{"sorry,":34.4}),
 ("M4-02","MIA",37.87,40.35,"Leo... my hand's slipping.",{"my":39.01,"hand's":39.27}),
 ("L4-04","LEO",40.65,43.47,"I've got you. Keep walking. Count the stripes.",{"got":40.83,"walking.":41.73}),
 ("O4-01","OWEN",43.77,46.89,"Twenty-nine... thirty...",{"Twenty-nine...":43.95,"thirty...":46.2}),
 ("S4-03","STILLWELL",47.39,50.42,"Thirty-one stripes... and room for four more.",{}),
 ("O4-02","OWEN",52.50,57.02,"My inhaler! I dropped my inhaler! I can't breathe!",{}),
 ("A4-02","AVA",57.18,59.11,"Don't open your eyes, Owen!",{}),
 ("S4-04","STILLWELL",62.39,65.80,"Here it is, sweetie. Just open your eyes... and take it.",{"open":63.94}),
]
EVENTS = [("tweet",12.05,13.95),("freeze",14.03,17.03),("hum",21.68,24.48),("knock",28.96,30.66),("fall",50.5,52.4),("kneel",59.19,62.09),("flutter",65.88,68.28),("card",68.43,73.43)]
HZ = 60
lines = []
for lid, spk, s, e, text, pins in LINES:
    ws = text.split()
    w8 = [len(re.sub(r"[^A-Za-z]", "", w)) + 1.5 + (2.5 if re.search(r"[.,!?]$", w) else 0) for w in ws]
    tot = sum(w8); t = s; out = []
    for w, k in zip(ws, w8):
        d = (e - s) * k / tot
        out.append({"w": w, "s": round(t, 3), "e": round(t + d * 0.85, 3)}); t += d
    for i, w in enumerate(ws):
        if w in pins:
            sh = pins[w] - out[i]["s"]
            for j in range(len(out)):
                if j >= i: out[j]["s"] = round(out[j]["s"] + sh * (1 if j == i else max(0, 1 - (j - i) * 0.3)), 3); out[j]["e"] = round(max(out[j]["s"] + 0.08, out[j]["e"] + sh * (1 if j == i else max(0, 1 - (j - i) * 0.3))), 3)
    n = int((e - s) * HZ) + 1
    env = [round(max(0, 0.55 + 0.45 * math.sin(i / HZ * 23 + len(lid)) * math.sin(i / HZ * 7.1)), 3) for i in range(n)]
    lines.append({"id": lid, "spk": spk, "s": s, "e": e, "words": out, "env": env})
dur = 73.63
json.dump({"dur": dur, "frames": round(dur * 30), "fps": 30, "envHz": HZ, "lines": lines, "events": [{"k": k, "s": s, "e": e} for k, s, e in EVENTS], "provisional": True}, open("src/sign/plan4.json", "w"))
print("wrote provisional plan4.json")
