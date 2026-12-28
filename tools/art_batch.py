"""Prepares generated art batches (pf-*, m-*, face-*) for the web. Usage: python3 tools/art_batch.py <folder>"""
import sys, os, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
U = sys.argv[1]; O = 'public/art'
def cut(path, tol, hole, hat=False):
    """background removal for inked objects on one flat colour: outer edges are black line, so edges un-mix to ink"""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); H, W, _ = a.shape
    ring = np.concatenate([a[:12].reshape(-1, 3), a[:, :12].reshape(-1, 3), a[:, -12:].reshape(-1, 3)]); bg = np.median(np.concatenate([a[:26, :26].reshape(-1, 3), a[:26, -26:].reshape(-1, 3)]) if hat else ring, 0)
    s = nd.gaussian_filter(a, (0.8, 0.8, 0)); d = np.abs(s - bg).max(2); m = d < tol
    lab, n = nd.label(m); size = np.bincount(lab.ravel()); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    out = np.zeros(n + 1, bool); out[edge] = True
    for k in range(1, n + 1):  # see-through gaps must be big and really flat, so chrome is left alone
        if not out[k] and hole and size[k] > hole and np.abs(s[lab == k] - bg).mean() < tol * 0.45: out[k] = True
    out[0] = False; B = out[lab]
    near = nd.binary_dilation(B, iterations=3); al = np.ones((H, W), np.float32); al[B] = 0
    e = near & ~B; lum = s.mean(2); k = np.clip(1 - lum / bg.mean(), 0, 1) if bg.mean() < 200 else 1
    al[e] = np.clip((np.abs(a - bg).max(2)[e] - 6) / 60, 0, 1); rgb = a.copy(); w = (1 - al)[..., None]
    rgb = np.where(e[..., None], np.clip((a - bg * w) / np.maximum(1 - w, 0.15), 0, 255), a); rgb[B] = (5, 6, 15)
    return np.dstack([rgb, al * 255]).astype(np.uint8)
def save(im, name, q=84): im.save(f'{O}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{O}/{name}.webp') // 1024, 'KB')
for f in sorted(glob.glob(f'{U}/**/*.png', recursive=True)):
    k = os.path.basename(f)[:-4]
    if k.startswith('pf-'): save(Image.open(f).convert('RGB').resize((1008, 1325), Image.LANCZOS), k, 82)
    elif k.startswith('room-'): save(Image.open(f).convert('RGB').resize((840, 630), Image.LANCZOS), k, 80)
    elif k.startswith('cut-'): save(Image.open(f).convert('RGB').resize((1160, 870), Image.LANCZOS), k, 80)
    elif k.startswith('low-'): save(Image.open(f).convert('RGB').resize((1152, 768), Image.LANCZOS), k, 82)
    elif k == 'm-barrier': im = Image.open(f).convert('RGB'); save(im.resize((512, 512), Image.LANCZOS), k, 84)
    elif k in ('m-shieldplate', 'm-satellite', 'm-radar', 'm-target'):  # panels: trimmed tight, the game reads their shape from the file
        im = Image.fromarray(cut(f, 16, 90)); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); im.thumbnail((512, 512), Image.LANCZOS); save(im, k, 88)
    elif k.startswith('m-'):
        im = Image.fromarray(cut(f, 16, 90 if k in ('m-van', 'm-pirate', 'm-building', 'm-guard', 'm-watertank', 'm-sentry', 'm-submarine', 'm-yacht', 'm-convoy', 'm-freight', 'm-saloon', 'm-deckhand', 'm-reactor', 'm-turret', 'm-crane', 'm-drone', 'm-vent', 'm-barricade', 'm-beacon', 'm-cannon', 'm-coral', 'm-cruiser', 'm-cryomachine', 'm-hearse', 'm-labship', 'm-lamp', 'm-lantern', 'm-neonsign', 'm-racer', 'm-subway') else 0)); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); im.thumbnail((512, 512), Image.LANCZOS)
        p = Image.new('RGBA', (512, 512), (5, 6, 15, 0)); p.paste(im, ((512 - im.width) // 2, 512 - im.height)); print(k, 'aspect', round(im.width / im.height, 3)); save(p, k, 88)
    elif k == 'ship-wall': im = Image.open(f).convert('RGB'); save(im.resize((800, round(800 * im.height / im.width)), Image.LANCZOS), k, 80)
    elif k == 'ship-exterior': q = cut(f, 9, 40); lab, n = nd.label(nd.binary_dilation(q[..., 3] > 60, iterations=3)); q[lab != 1 + np.argmax(np.bincount(lab.ravel())[1:]), 3] = 0; im = Image.fromarray(q); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()); save(im.resize((1160, round(1160 * im.height / im.width)), Image.LANCZOS), k, 86)
    elif k.startswith('planet-'):  # lit from the front on pure black: anything black and joined to the edge is sky
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); d = nd.gaussian_filter(a.max(2), 0.8); lab, n = nd.label(d < 14); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); size = np.bincount(lab.ravel())
        out = np.isin(lab, edge[edge > 0]) if k != 'planet-neon' else (lab > 0) & (np.isin(lab, edge[edge > 0]) | (size[lab] > 400))
        al = nd.gaussian_filter((~out).astype(np.float32), 1.0) if k != 'planet-sun' else np.where(nd.binary_dilation(out, iterations=26), np.clip(a.max(2) / 150, 0, 1), 1)
        im = Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8)); save(im.resize((420, 420), Image.LANCZOS), k, 86)
    elif k.startswith('face-'):
        im = Image.fromarray(cut(f, 26, 0 if k in ('face-johnny', 'face-midnight', 'face-mercury', 'face-conductor') else 120, k in ('face-sixgun', 'face-preacher'))); save(im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS), k, 86)
