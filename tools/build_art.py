# Converts the Stellarium "modern" illustrations into small WebP files and an anchor table (art.json).
# Usage: python build_art.py <folder with index.json and illustrations/> <stars.8.json> <project folder>
import json,sys,os
from PIL import Image
src,stars,out=sys.argv[1:4]
os.makedirs(out+'/art',exist_ok=True)
pos={f['id']:f['geometry']['coordinates'] for f in json.load(open(stars,encoding='utf8'))['features']}
rows=[]
for c in json.load(open(src+'/index.json',encoding='utf8'))['constellations']:
    im=c.get('image')
    if not im: continue
    a=im['anchors']
    if any(x['hip'] not in pos for x in a): print('no anchor',c['id']); continue
    k=c['id'].split()[-1]; w,h=im['size']; p=Image.open(src+'/'+im['file']).convert('L'); s=320/max(p.size); p=p.resize((round(p.width*s),round(p.height*s)),Image.LANCZOS); p.save(f'{out}/art/{k}.webp',quality=62)
    rows.append([k]+[[round(x['pos'][0]/w,4),round(x['pos'][1]/h,4),round(pos[x['hip']][0]%360,3),round(pos[x['hip']][1],3)] for x in a])
open(out+'/art/art.json','w').write('[\n'+',\n'.join(map(json.dumps,rows))+'\n]\n'); print(len(rows))
