"""Erzeugt js/data/exercises.js aus den ExerciseDB-Daten und den Übersetzungen.
Aufruf: python3 tools/build-exercises.py"""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
P = lambda f: os.path.join(H, f)
src1 = json.load(open(P('exercisedb-selected.json'), encoding='utf-8'))
src2 = json.load(open(P('exercisedb-selected-2.json'), encoding='utf-8'))
src3 = json.load(open(P('exercisedb-selected-3.json'), encoding='utf-8'))
src4 = json.load(open(P('exercisedb-selected-4.json'), encoding='utf-8'))  # Version 3.1, Animation direkt in 360 px
src5 = json.load(open(P('exercisedb-selected-5.json'), encoding='utf-8'))  # Version 3.2, Zuhause: Kurz-/Langhantel, Bank, Bänder
src6 = json.load(open(P('exercisedb-selected-6.json'), encoding='utf-8'))  # Version 3.3, Bänder und Zusatzgewicht
src7 = json.load(open(P('exercisedb-selected-7.json'), encoding='utf-8'))  # Version 3.7, Pistol Squat und Arme

def lines(f):
    for line in open(P(f), encoding='utf-8'):
        line = line.strip()
        if line and not line.startswith('#'): yield line.split('|')

tr = {}
for f in ('translations-1.txt', 'translations-2.txt'):          # id|de|ar|de-Schritte|ar-Schritte
    for i, de, ar, sde, sar in lines(f): tr[i] = dict(de=de, ar=ar, sde=sde.split('~'), sar=sar.split('~'))
for f in ('translations-tr-1.txt', 'translations-tr-2.txt'):    # id|tr|tr-Schritte
    for i, t, st in lines(f): tr[i].update(tr_=t, str_=st.split('~'))
for f in ('translations-3.txt', 'translations-4.txt', 'translations-5.txt', 'translations-6.txt'):  # id|de|ar|tr|de|ar|tr
    for i, de, ar, t, sde, sar, st in lines(f):
        tr[i] = dict(de=de, ar=ar, tr_=t, sde=sde.split('~'), sar=sar.split('~'), str_=st.split('~'))
O2ID = {o['omer']: o['id'] for o in src4 + src5 + src6 + src7}
for f in ('translations-7.txt', 'translations-8.txt', 'translations-9.txt', 'translations-10.txt', 'translations-11.txt'):   # Schlüssel = Nummer der 360-px-Animation
    for o, de, ar, t, sde, sar, st in lines(f):
        tr[O2ID[o]] = dict(de=de, ar=ar, tr_=t, sde=sde.split('~'), sar=sar.split('~'), str_=st.split('~'))

EQ = {'bodyweight': 'body', 'warmup': 'body', 'stretch': 'body', 'dumbbell': 'db', 'barbell': 'bb', 'kettlebell': 'kb',
      'band': 'band', 'cable': 'cable', 'machine': 'mach', 'vest': 'vest'}
EQ_OTHER = {'medicine ball': 'mb', 'stability ball': 'ball', 'rope': 'rope'}
BP = {'back': 'back', 'chest': 'chest', 'shoulders': 'shoulders', 'upper arms': 'arms', 'lower arms': 'arms',
      'upper legs': 'legs', 'lower legs': 'legs', 'waist': 'core', 'cardio': 'full', 'neck': 'shoulders'}
NEEDS_BAR = {'o3313', 'o1767', '72BC5Za', '0V2YQjW', 'uTBt1HV', 'BaE7O6U', 'HMzLjXx', 'Gk1r408', 'QOA0FD0', 'JsOV1SU', 'YAk5dIw', 'lBDjFxJ', 'dVeWXf2', 'I3tsCnC', '9WTm7dq', '1YUWDNZ', 'r1XNRYB', 'Qqi7bko', 'VnfUNW7', 'VPPtusI', '4Ml7QFO'}
NEEDS_BENCH = {'o0129', 'o0320', 'o0324', 'o0326', 'o3541', 'o3542', 'o0337', 'o0352', 'o0292', 'o0369', 'o0368', 'o0374', 'o0404', 'o0436', 'o0291', 'o0339', 'o1379', 'o0073', 'o0088', 'o0092', 'o0099', 'o0114', 'o1412', 'o1411', 'o0026', 'o1719', 'o0060', 'o0454', 'o2432', 'o0449', 'o3010', 'o3523', 'o1423', 'o0620', 'o0570', 'o1775', 'o0756', 'o3670', 'o1754', 'qx4fgX7', '7vG5o25', 'SpYC0Kp', 'yz9nUhF', 'ESOd5Pl', '9XjtHvS', 'EIeI8Vf', 'qOgPVf6', 'EMpUwRI', 'B3Rxp6L', 'mpKZGWz', 'DwhEmmE',
               '7jGOBF3', 'F3xgbjF', '3TZduzM', 'J6Dx1Mu', 'GrO65fd', 'kTbSH9h', '9RT8oQW', 'MU9HnE7'}
# Explosivkraft (Sprünge, Würfe, Reißen, Umsetzen)
POWER = {'o0371', 'o0640', 'o1750', 'LIlE5Tn', 'dK9394r', 'SiWCcTN', 'UHJlbu3', 'aXcUyKb', 'ktf3nvW', 'wigSg76', 'PM1PZjg', 'uZKq7lo', '1gFNTZV',
         'SGY8Zui', 'dG5Smob', '6pTkI99', '7Hg55JG', 'M74kdvm', '7Ba7bQ2', 'S37C94C', 'oHg8eop', 'PsVS1QP', 'LHWF7us', 'Qoujh3Q', 'JsOV1SU'}
TIMED = {'o3548': 30, 'o1775': 20, 'XooAdhl': 20, 'ZuXu4Eq': 20, 'sVQCCeG': 30, 'RKjH6Lt': 30, 'qPEzJjA': 40, 'hCjGsRQ': 45, 'CosupLu': 30, 'UVo2Qs2': 30, 'VBAWRPG': 45, 'UpWmA5E': 20, '0Yz8WdV': 30}
STRETCH = {'01qpYSe'}
WARM = {'mr7pkqP'}
KG = {'dumbbell': 10, 'barbell': 30, 'kettlebell': 12, 'cable': 15, 'machine': 25, 'other': 5, 'vest': 10}

out = []; warm_n = 0
for o in src1 + src2 + src3 + src4 + src5 + src6 + src7:
    t = tr.get(o['id']); assert t and 'tr_' in t, ('Übersetzung fehlt', o['id'], o['en'])
    g = o['g']
    eq0 = EQ_OTHER.get(o['eq'][0]) or EQ.get(g, 'body')
    eq = [eq0] + (['bar'] if o['id'] in NEEDS_BAR else []) + (['bench'] if o['id'] in NEEDS_BENCH else [])
    if o in src1 and g == 'warmup':
        warm_n += 1; cat = 'warmup' if warm_n <= 8 else 'stretch'
    elif o['id'] in STRETCH: cat = 'stretch'
    elif o['id'] in WARM: cat = 'warmup'
    elif g in ('warmup', 'stretch'): cat = g
    elif o['id'] in POWER: cat = 'power'
    else: cat = 'warmup' if o['bp'] == ['cardio'] else 'strength'
    weighted = g in KG and eq0 not in ('ball',)
    if cat in ('warmup', 'stretch'): d = dict(mode='time', w=False, sets=1, reps=10, t=30, kg=0, rest=10)
    elif o['id'] in TIMED: d = dict(mode='time', w=weighted and o['id'] == 'qPEzJjA', sets=3, reps=10, t=TIMED[o['id']], kg=16 if o['id'] == 'qPEzJjA' else 0, rest=45)
    elif cat == 'power': d = dict(mode='reps', w=weighted, sets=4, reps=5, t=20, kg=KG.get(g, 0), rest=120)
    else: d = dict(mode='reps', w=weighted, sets=3, reps=10 if weighted else 12, t=30, kg=KG.get(g, 0), rest=90 if weighted else 60)
    out.append(dict(id=o['id'], g=g, cat=cat, eq=eq, mu=BP[o['bp'][0]], tm=o['tm'], sm=o['sm'][:4],
                    gif=f"assets/anim/{o['id']}.webp",
                    name=dict(en=o['en'], de=t['de'], ar=t['ar'], tr=t['tr_']),
                    steps=dict(en=[s for s in o['ins'] if s][:5], de=t['sde'], ar=t['sar'], tr=t['str_']), def_=d))
# Gewichtsweste: Varianten der Körpergewichtsübungen (gleiche Animation, Weste wird nur angezogen)
VEST_TAG = dict(en=' (weighted vest)', ar=' (بسترة أثقال)', tr=' (ağırlık yeleği ile)')
VEST_STEP = dict(en='Put the weighted vest on snugly so it does not bounce. Start light and add weight only when every rep stays clean.',
                 de='Gewichtsweste eng anlegen, sie darf nicht wackeln. Leicht anfangen und erst steigern, wenn jede Wiederholung sauber bleibt.',
                 ar='ارتدِ سترة الأثقال بإحكام حتى لا تهتز. ابدأ بوزن خفيف وزِد فقط عندما يبقى كل تكرار نظيفًا.',
                 tr='Ağırlık yeleğini sallanmayacak şekilde sıkıca giy. Hafif başla, her tekrar temiz kalınca ağırlığı artır.')
by_id = {e['id']: e for e in out}
VT = json.load(open(P('vest-texts.json'), encoding='utf-8'))   # eigene Texte, wo die der Grundübung nicht zum Bild passen
for base, de, kg, *mehr in lines('vest-variants.txt'):
    mu, cat, hart = (mehr + [''] * 3)[:3]
    b = by_id[base]; bd = b['def_']; kg = int(kg); cat = cat or b['cat']; mu = mu or b['mu']
    if base in TIMED: d = dict(mode='time', w=True, sets=3, reps=10, t=TIMED[base], kg=kg, rest=60)
    elif cat == 'power': d = dict(mode='reps', w=True, sets=4, reps=6, t=20, kg=kg, rest=120)
    else: d = dict(mode='reps', w=True, sets=3, reps=8, t=30, kg=kg, rest=90)
    eq = ['vest'] + [q for q in b['eq'] if q in ('bar', 'bench')]
    name, steps = VT.get(base, {}).get('name', b['name']), VT.get(base, {}).get('steps', b['steps'])
    out.append(dict(b, id='v' + base, g='vest', cat=cat, mu=mu, eq=eq, def_=d,
                    name=dict(de=de, **{l: name[l] + VEST_TAG[l] for l in ('en', 'ar', 'tr')}),
                    steps={l: [VEST_STEP[l]] + ([VT['_hart'][l]] if hart else []) + steps[l] for l in ('en', 'de', 'ar', 'tr')}))
# Bilder mit sichtbarer Gewichtsweste: liegt assets/anim/weste-<Grund-ID>.webp vor, wird es automatisch benutzt
mit_weste = {e['id'][1:] for e in out if e['g'] == 'vest' and e['id'][0] == 'v' and e['id'][1:] in by_id}
for e in out:
    if 'vest' in e['eq'] and e['id'] not in mit_weste:
        w = f"assets/anim/weste-{os.path.basename(e['gif'])}"
        if os.path.exists(P('../' + w)): e['gif'] = w
assert len({e['id'] for e in out}) == len(out)
js = "// Automatisch erzeugt von tools/build-exercises.py – nicht von Hand ändern.\n" \
     "// Quelle: ExerciseDB (oss.exercisedb.dev), Übersetzungen DE/AR/TR: tools/translations-*.txt\n" \
     "export const EXERCISES = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('"def_"', '"def"') + ";\n"
open(P('../js/data/exercises.js'), 'w', encoding='utf-8').write(js)
from collections import Counter
print(len(out), 'Übungen', dict(Counter(e['cat'] for e in out)), dict(Counter(e['eq'][0] for e in out)))
