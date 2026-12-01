"""Rechnet die ExerciseDB-GIFs (180 px) sauber auf 360 px hoch, schärft nach und speichert
sie als animiertes WebP (kleiner als GIF). Aufruf: python3 tools/upscale-anim.py"""
import os, sys
from PIL import Image, ImageFilter, ImageSequence
H = os.path.dirname(os.path.abspath(__file__))
SRC, DST = os.path.join(H, '..', 'assets', 'gif'), os.path.join(H, '..', 'assets', 'anim')
os.makedirs(DST, exist_ok=True)
n = 0
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.gif'): continue
    out = os.path.join(DST, f[:-4] + '.webp')
    if os.path.exists(out) and '--force' not in sys.argv: continue
    im = Image.open(os.path.join(SRC, f))
    frames, durs = [], []
    for fr in ImageSequence.Iterator(im):
        rgb = fr.convert('RGB').resize((360, 360), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=90, threshold=2))
        frames.append(rgb); durs.append(fr.info.get('duration', 100) or 100)
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=durs, loop=0, quality=82, method=6)
    n += 1
print(n, 'Animationen umgewandelt')
