import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Silhuetas de brinquedo, olhos luminosos e uma malha por espécie.
const styles={
  ghost:[0x9870e7,0x77fff4, .84,.65],
  skeleton:[0xffddbd,0xff7986, .79,.62],
  zombie:[0x64dba9,0xffde6a, .71,.74],
  orc:[0xff785d,0xffea96, .96,.72],
  vampire:[0x6746bd,0xff83c5, .72,.66],
  darkknight:[0x344176,0x72dfff, .8,.78]
};
const cache=new Map();
export function monster(type,boss=false){
  const key=type+Number(boss);
  if(cache.has(key))return cache.get(key);
  const [coat,light,w,h]=styles[type], ink=0x281d53,cream=0xfff6db;
  const parts=[];
  function part(g,c,x,y,z,a=0){
    g.rotateZ(a);g.translate(x,y,z);
    const geo=g.index?g.toNonIndexed():g;
    geo.deleteAttribute('uv');
    const col=new T.Color(c),arr=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<arr.length;i+=3)col.toArray(arr,i);
    geo.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(geo);
  }
  const box=(x,y,z,a,b,d,c,r=.035,t=0)=>part(new RoundedBoxGeometry(a,b,d,1,r),c,x,y,z,t);
  const point=(x,y,z,r,h,c,a=0)=>part(new T.ConeGeometry(r,h,6),c,x,y,z,a);
  const jewel=(x,y,z,r,c)=>part(new T.OctahedronGeometry(r),c,x,y,z);
  const y=.19+h/2;
  box(0,y,0,w,h,.54,coat,.14);
  box(0,y+.027,.247,w*.8,.278,.086,ink,.08);
  for(const s of [-1,1]){
    box(s*.134,y+.04,.3,.079,.154,.028,light,.014,s*.19);
    box(s*.13,y+.083,.317,.044,.042,.012,cream,.006);
    if(type!=='ghost')box(s*.176,.115,.05,.223,.21,.35,ink,.07);
    if(type==='vampire'){
      part(new T.ConeGeometry(.18,.47,4).scale(1,1,.5),coat,s*.48,.53,0,-s*.89);
      point(s*.083,y-.143,.275,.044,.14,cream,Math.PI);
    }else if(type==='orc'){
      point(s*.37,.93,0,.109,.28,cream,-s*.42);
      box(s*.47,.36,.07,.233,.25,.32,light,.075);
    }else if(type==='ghost'){
      jewel(s*.48,.39,.015,.115,light);
      jewel(s*.23,.19,0,.139,coat);
    }else if(type==='skeleton'){
      box(s*.11,.245,.26,.058,.13,.055,ink,.017);
      box(s*.4,.36,.04,.116,.23,.175,cream,.049);
    }else if(type==='zombie'){
      box(s*.38,.42,.18,.15,.18,.32,coat,.064);
      box(s*.09,.96,0,.135,.235,.12,light,.06,-s*.64);
    }else{
      box(s*.34,.52,0,.153,.4,.63,coat,.05);
      point(s*.26,1,0,.105,.34,light,-s*.32);
    }
  }
  if(type==='ghost')jewel(0,.96,0,.137,light);
  if(type==='darkknight')box(0,.86,0,.109,.33,.62,light,.04);
  if(type==='skeleton')box(0,.26,.26,.06,.12,.054,ink);
  if(boss){
    box(0,h+.23,0,.52,.105,.36,0xffb33a);
    for(let i=-1;i<=1;i++)point(i*.17,h+.36,0,.101,i?.22:.325,0xffdf61);
    jewel(0,h+.29,.204,.082,light);
  }
  const g=mergeGeometries(parts);
  for(const p of parts)p.dispose();
  g.userData.shared=true;cache.set(key,g);return g;
}
