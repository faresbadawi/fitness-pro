"""Erzeugt js/data/exercises.js aus den ExerciseDB-Daten und den Übersetzungen.
Aufruf: python3 tools/build-exercises.py"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__))
src = json.load(open(os.path.join(H, 'exercisedb-selected.json'), encoding='utf-8'))
tr = {}
for f in ('translations-1.txt', 'translations-2.txt'):
    for line in open(os.path.join(H, f), encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'): continue
        i, de, ar, sde, sar = line.split('|')
        tr[i] = dict(de=de, ar=ar, sde=sde.split('~'), sar=sar.split('~'))
EQ = {'bodyweight':'body','warmup':'body','dumbbell':'db','barbell':'bb','kettlebell':'kb','band':'band','cable':'cable','machine':'mach'}
BP = {'back':'back','chest':'chest','shoulders':'shoulders','upper arms':'arms','lower arms':'arms','upper legs':'legs','lower legs':'legs','waist':'core','cardio':'full'}
NEEDS_BAR = {'lBDjFxJ','dVeWXf2','I3tsCnC','9WTm7dq','1YUWDNZ','r1XNRYB'}
NEEDS_BENCH = {'SpYC0Kp','yz9nUhF','ESOd5Pl','9XjtHvS','EIeI8Vf','qOgPVf6','EMpUwRI'}
TIMED = {'RKjH6Lt': 30, 'qPEzJjA': 40}
out = []; warm_n = 0; missing = [o['id'] for o in src if o['id'] not in tr]
assert not missing, missing
for o in src:
    t = tr[o['id']]; g = o['g']
    eq = [EQ[g]] + (['bar'] if o['id'] in NEEDS_BAR else []) + (['bench'] if o['id'] in NEEDS_BENCH else [])
    if g == 'warmup':
        warm_n += 1; cat = 'warmup' if warm_n <= 8 else 'stretch'
    else:
        cat = 'cardio' if o['bp'] == ['cardio'] else 'strength'
    weighted = g in ('dumbbell', 'barbell', 'kettlebell', 'cable', 'machine')
    if cat in ('warmup', 'stretch'): d = dict(mode='time', w=False, sets=1, reps=10, t=30, kg=0, rest=10)
    elif o['id'] in TIMED: d = dict(mode='time', w=weighted, sets=3, reps=10, t=TIMED[o['id']], kg=16 if weighted else 0, rest=45)
    else: d = dict(mode='reps', w=weighted, sets=3, reps=12 if not weighted else 10, t=30,
                   kg={'dumbbell':10,'barbell':30,'kettlebell':12,'cable':15,'machine':25}.get(g, 0), rest=60 if not weighted else 90)
    en_steps = [s for s in o['ins'] if s][:5]
    out.append(dict(id=o['id'], g=g, cat=cat, eq=eq, mu=BP[o['bp'][0]], tm=o['tm'], sm=o['sm'][:4],
                    gif=f"assets/gif/{o['id']}.gif",
                    name=dict(en=o['en'], de=t['de'], ar=t['ar']),
                    steps=dict(en=en_steps, de=t['sde'], ar=t['sar']), def_=d))
js = "// Automatisch erzeugt von tools/build-exercises.py – nicht von Hand ändern.\n" \
     "// Quelle: ExerciseDB (oss.exercisedb.dev), Übersetzungen DE/AR: tools/translations-*.txt\n" \
     "export const EXERCISES = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('"def_"', '"def"') + ";\n"
open(os.path.join(H, '..', 'js', 'data', 'exercises.js'), 'w', encoding='utf-8').write(js)
print(len(out), 'Übungen geschrieben')
