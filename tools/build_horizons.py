# Computes the real skyline around each place from open elevation tiles and writes horizons.json.
# Usage: python build_horizons.py <tile cache folder> ../horizons.json      (needs numpy and Pillow)
# Tiles: Mapzen/Tilezen terrarium tiles on AWS Open Data.
import sys, os, io, json, math, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
cache, out = sys.argv[1:3]; os.makedirs(cache, exist_ok=True)
PLACES = {'Palma':(39.57,2.65),'Sóller':(39.766,2.715),'Valldemossa':(39.711,2.622),'Lluc':(39.822,2.885),'Inca':(39.721,2.911),'Manacor':(39.57,3.209),'Alcúdia':(39.853,3.121),'Andratx':(39.575,2.42),'Campos':(39.431,3.019),'Madrid':(40.42,-3.7),'Barcelona':(41.39,2.17),'Valencia':(39.47,-.38),'Seville':(37.39,-5.98),'Málaga':(36.72,-4.42),'Bilbao':(43.26,-2.93),'Zaragoza':(41.65,-.89),'Las Palmas':(28.12,-15.43)}
R = 6371000
def path(z, x, y): return f'{cache}/{z}_{x}_{y}.png'
def get(t):
    p = path(*t)
    if not os.path.exists(p):
        for k in range(3):
            try:
                b = urllib.request.urlopen('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % t, timeout=20).read(); open(p, 'wb').write(b); break
            except Exception as e:
                if k == 2: raise
mem = {}
def tile(z, x, y):
    if (z, x, y) not in mem:
        a = np.asarray(Image.open(path(z, x, y)).convert('RGB')).astype(float); mem[z, x, y] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return mem[z, x, y]
def pix(z, lat, lon):
    n = 256 * 2 ** z; s = np.sin(np.radians(lat)); return (lon + 180) / 360 * n, (.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
def rays(lat, lon):
    az = np.radians(np.arange(360))[:, None]; d = np.concatenate([np.arange(400, 30000, 100), np.arange(30000, 130000, 500)])[None, :]; a = d / R
    la = math.radians(lat); p = np.arcsin(math.sin(la) * np.cos(a) + math.cos(la) * np.sin(a) * np.cos(az)); q = math.radians(lon) + np.arctan2(np.sin(az) * np.sin(a) * math.cos(la), np.cos(a) - math.sin(la) * np.sin(p))
    return d, np.degrees(p), np.degrees(q)
def split(d): return d[0] < 30000
def need(lat, lon):
    d, p, q = rays(lat, lon); s = set()
    for z, m in ((11, split(d)), (8, ~split(d))):
        x, y = pix(z, p[:, m], q[:, m]); s |= {(z, int(i), int(j)) for i, j in set(zip((x // 256).astype(int).ravel(), (y // 256).astype(int).ravel()))}
    x, y = pix(11, np.float64(lat), lon); s.add((11, int(x // 256), int(y // 256))); return s
def sample(z, lat, lon):
    x, y = pix(z, lat, lon); x = x.astype(int); y = y.astype(int); o = np.zeros(x.shape); tx, ty = x // 256, y // 256
    for i, j in set(zip(tx.ravel(), ty.ravel())):
        m = (tx == i) & (ty == j); o[m] = tile(z, int(i), int(j))[y[m] % 256, x[m] % 256]
    return np.maximum(o, 0)
tiles = set().union(*(need(*v) for v in PLACES.values())); print(len(tiles), 'tiles')
with ThreadPoolExecutor(12) as ex: list(ex.map(get, tiles))
res = {}
for name, (lat, lon) in PLACES.items():
    d, p, q = rays(lat, lon); m = split(d); h = np.concatenate([sample(11, p[:, m], q[:, m]), sample(8, p[:, ~m], q[:, ~m])], 1)
    eye = float(sample(11, np.array([[lat]]), np.array([[lon]]))[0, 0]) + 2
    ang = np.degrees(np.arctan2(h - eye - d ** 2 / (2 * R) * .87, d)); res[name] = [round(float(x), 2) for x in ang.max(1)]
    k = int(np.argmax(ang.max(1))); print(name, round(eye), 'm, highest', res[name][k], 'deg at azimuth', k)
open(out, 'w', encoding='utf8').write('{\n' + ',\n'.join(f'{json.dumps(k, ensure_ascii=False)}: {json.dumps(v)}' for k, v in res.items()) + '\n}\n')
