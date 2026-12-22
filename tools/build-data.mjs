// Builds sky.json from the d3-celestial 0.7.35 catalogue files (BSD-3-Clause).
// Usage: npm i d3-geo@3 && node build-data.mjs <folder with the source .json files> ../sky.json
import fs from 'fs';import{geoContains}from'd3-geo';
const R=f=>JSON.parse(fs.readFileSync(process.argv[2]+'/'+f+'.json'));
const r=(x,n=2)=>+(+x).toFixed(n), ra=x=>r((x+360)%360,3);
const names=R('starnames');
const stars=R('stars.6').features.map(f=>{const n=names[f.id]||{},p=f.properties,[a,d]=f.geometry.coordinates;
 const row=[ra(a),r(d,3),r(p.mag),r(p.bv||0)];const des=(n.bayer||n.flam)?(n.bayer||n.flam)+' '+n.c:'';
 if(n.name||(des&&p.mag<4.6))row.push(n.name||'',des);return row}).sort((a,b)=>a[2]-b[2]);
const cons=R('constellations').features.map(f=>[f.id,f.properties.la||f.properties.name,f.properties.en,+f.properties.rank,ra(f.geometry.coordinates[0]),r(f.geometry.coordinates[1]),f.properties.es]);
const lines=R('constellations.lines').features.map(f=>[f.id,f.geometry.coordinates.map(l=>l.flatMap(([a,d])=>[ra(a),r(d)]))]);
const mw=R('mw').features,N=15000,pts=[],cnt=[0,0,0,0,0];
for(let i=0;i<N;i++){const z=1-2*(i+.5)/N,a=(i*137.50776405)%360,d=Math.asin(z)*180/Math.PI;let l=0;
 for(let k=0;k<5;k++)if(geoContains(mw[k],[a>180?a-360:a,d])){l++;cnt[k]++}
 if(l)pts.push([r(a,1),r(d,1),l])}
console.log('mw frac',cnt.map(c=>c/N),pts.length,stars.length,lines.length,cons.length);
const j=(n,a)=>`"${n}":[\n${a.map(x=>JSON.stringify(x)).join(',\n')}\n]`;
fs.writeFileSync(process.argv[3],'{'+[j('stars',stars),j('constellations',cons),j('lines',lines),j('milkyway',pts)].join(',\n')+'}\n');
