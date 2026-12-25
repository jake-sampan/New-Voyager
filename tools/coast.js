// Natural Earth 1:10m land (public domain) -> one SVG path for the map. node tools/coast.js land.json islands.json
const fs=require('fs');
const box=[-138,46.4,-120.6,59.8];
const rad=Math.PI/180, X=l=>(l+138)*100, Y=a=>(Math.log(Math.tan(Math.PI/4+59.8*rad/2))-Math.log(Math.tan(Math.PI/4+a*rad/2)))/rad*100;
const clip=(r,i,s,v)=>{const o=[],ok=p=>s*(p[i]-v)>=0;r.forEach((p,k)=>{const q=r[(k+r.length-1)%r.length];if(ok(p)!==ok(q)){const t=(v-q[i])/(p[i]-q[i]);o.push(i?[q[0]+t*(p[0]-q[0]),v]:[v,q[1]+t*(p[1]-q[1])])}if(ok(p))o.push(p)});return o};
let d='',n=0;
for(const f of process.argv.slice(2))for(const g of JSON.parse(fs.readFileSync(f)).features){
 const polys=g.geometry.type==='Polygon'?[g.geometry.coordinates]:g.geometry.coordinates;
 for(const poly of polys)for(let r of poly){
  r=clip(clip(clip(clip(r,0,1,box[0]),0,-1,box[2]),1,1,box[1]),1,-1,box[3]);
  if(r.length<3)continue;
  d+='M'+r.map(p=>X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('L')+'Z';n++;
 }}
fs.writeFileSync(__dirname+'/coast.txt',d);console.log(n,'rings',d.length,'bytes');
