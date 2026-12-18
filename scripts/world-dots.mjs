// Rebuilds lib/world-dots.json. Needs: npm i --no-save topojson-client d3-geo world-atlas
import {feature} from 'topojson-client';import {geoContains} from 'd3-geo';import fs from 'fs';
const land=feature(JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json')),'land');const W=110,H=52,rows=[];
for(let y=0;y<H;y++){const lat=78-(y+.5)*(134/H);let r='';for(let x=0;x<W;x++){const lon=-180+(x+.5)*(360/W);r+=geoContains(land,[lon,lat])?'1':'0'}rows.push(r)}
console.log(rows.map(r=>r.replace(/0/g,' ').replace(/1/g,'#')).join('\n'));fs.writeFileSync('lib/world-dots.json',JSON.stringify(rows))
