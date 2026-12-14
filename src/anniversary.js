import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {costumeMesh} from './costumeMesh.js';

export const birthday={id:'jeny_month_1',n:'🎉 1 mês · Jeny',free:true,fur:'#fff8f1',fur2:'#ff966f',eyes:'#492145'};
const milk=[255,248,241],orange=[255,145,101],peach=[255,201,143],mint=[22,241,188],
  violet=[85,14,231],pink=[255,103,236],cyan=[88,219,255],gold=[255,220,31],ink=[64,27,60];
function star(radius,x,y,z){
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=radius*(i%2?.49:1);
    shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false}).translate(x,y,z);
}
// Same paw geometry for the lobby, in-game controllers and remote players.
export function partyPaw(side){
  const parts=[];
  const piece=(g,c)=>{
    const geo=g.index?g.toNonIndexed():g;
    const pos=geo.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){
      const k=typeof c==='function'?c(pos.getX(i),pos.getY(i)):c;
      colors.push(...k.map(v=>v/255));
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(geo);
  };
  piece(new T.SphereGeometry(.09,16,12),(x,y)=>y>.042+.012*Math.sin(x*70)?(side?peach:orange):(side?mint:pink));
  if(side){
    piece(star(.043,0,-.017,-.092),violet);
    for(let j=-1;j<=1;j++)piece(new T.SphereGeometry(.012,8,5).translate(.04*j,.054-.014*Math.abs(j),-.073),violet);
  }else{
    for(let j=-1;j<=1;j++)piece(new T.SphereGeometry(1,8,5).scale(.032,.036,.031).translate(.037*j,-.045,-.046),pink);
    piece(new T.SphereGeometry(.012,8,4).translate(.038,.031,-.075),orange);
  }
  return mergeGeometries(parts);
}
export function anniversary(b,neck,tracked){
  const {add,oval,loft,sweep,tuft,cord,base,tail}=costumeMesh(b,neck);
  const spot=(x,y)=>x<-.058+.046*Math.sin(y*19)?orange:milk;
  loft(milk,[[.303,.2,.162],[.334,.201,.163],[.442,.181,.151],[.629,.164,.141],[.705,.184,.138],[.761,.11,.094]]);
  for(const s of [-1,1]){
    const p=s<0?2:3,x=s*.1,pivot=[x,.34,0];
    loft(violet,[[.075,.094,.105,x],[.254,.098,.113,x],[.359,.094,.103,x],[.393,.074,.091,x]],p,pivot,14);
    loft(mint,[[.005,.087,.123,x,-.03],[.023,.102,.146,x,-.03],[.075,.102,.139,x,-.026],[.121,.097,.112,x]],p,pivot,16);
    for(let k=0;k<2;k++){
      const path=Array.from({length:6},(_,i)=>{
        const a=i*Math.PI*.8+k*.4,dx=.044*Math.sin(a);
        return [x+dx,.173+.087*k+.044*Math.cos(a),-.114+dx*dx*5];
      });
      for(let i=0;i<5;i++)add(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...path[i]),new T.Vector3(...path[i+1])),1,.0036,5),cyan,p,pivot);
    }
    sweep(s>0?milk:orange,[[s*.12,.696,0,.058,.067],[s*.192,.643,0,.082,.084],[s*.239,.562,-.023,.064,.074]],0);
    if(!tracked){
      const g=partyPaw(s>0).translate(s*.346,.487,-.113),attr=g.attributes.color;
      let i=0;add(g,()=>{const k=i++;return [attr.getX(k)*255,attr.getY(k)*255,attr.getZ(k)*255];});
    }
  }
  // Birthday cake on the shirt and hand-lettered month mark.
  add(star(.108,0,.432,-.172),gold);
  b.rounded(.08,.041,.014,.006,0,.427,-.177,peach);
  oval(pink,0,.448,-.184,.045,.014,.008);
  oval(orange,0,.466,-.186,.01,.011,.008);
  const letters=[[[0,2],[1,3],[1,0]],[[0,0],[0,3],[1,1],[2,3],[2,0]],[[2,0],[0,0],[0,3],[2,3]],[[2,3],[0,3],[0,1.5],[2,1.5],[2,0],[0,0]]];
  function pen(x,y,u,v){
    cord(ink,[[x,y,-.161],[u,v,-.161]],.0028,0,2);
  }
  letters.forEach((path,k)=>{
    const ox=[.076,.026,-.018,-.061][k];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      pen(ox-x*.014,.559+y*.013,ox-u*.014,.559+v*.013);
    }
  });
  pen(-.018,.605,-.032,.614);pen(-.032,.614,-.046,.605);pen(-.018,.578,-.039,.578);
  tuft(mint,[[-.062,.659,-.146],[.006,.655,-.16],[.107,.693,-.153]],.032,0);
  oval(pink,-.105,.653,-.133,.019,.019,.014);
  // Hooked tail with a dangling charm.
  const path=[[0,.395,.139],[.106,.307,.218],[.192,.185,.237],[.282,.134,.235],[.385,.154,.236],[.468,.232,.235],[.48,.342,.229],[.431,.445,.217],[.369,.505,.211],[.327,.523,.207]];
  const curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)));
  sweep(curve.getPoints(27).map((_,i)=>i<8?orange:i<12?peach:i<17?milk:pink),
    curve.getPoints(27).map(({x,y,z},i)=>[x,y,z,...Array(2).fill(i===27?.009:i===26?.045:.063+.018*Math.sin(i/27*Math.PI))]),4,12);
  tuft(mint,[[.228,.151,.197],[.307,.095,.195],[.364,.084,.202]],.043,4);
  cord(ink,[[.211,.216,.163],[.269,.17,.157],[.323,.176,.151]],.003,4);
  add(star(.032,.329,.175,.143),violet,4);
  loft(spot,[[.745,.058,.061],[.774,.164,.147],[.832,.237,.196],[.916,.279,.218],[1.021,.268,.212],[1.105,.223,.181],[1.161,.135,.098],[1.17,.036,.032]],1,neck,30);
  for(const s of [-1,1]){
    const coat=s>0?milk:orange,paint=s>0?pink:mint;
    sweep(coat,[[s*.158,1.019,0,.097,.104],[s*.208,1.118,0,.097,.071],[s*.247,1.234,.006,.047,.039],[s*.28,1.313,.01,.003,.004]],1,12);
    sweep(paint,[[s*.197,1.177,-.057,.058,.018],[s*.23,1.234,-.029,.052,.018],[s*.279,1.311,.007,.004,.006]]);
    for(let i=0;i<3;i++)oval(paint,s*(.184+i*.035),1.177-i%2*.024,-.06,.019,.043,.017,1,-s*.23);
    tuft(s>0?orange:coat,[[s*.199,1.014,0],[s*.278,.95,-.021],[s*.362,.993,-.05]],.069);
    tuft(s>0?mint:pink,[[s*.213,.931,-.058],[s*.263,.844,-.086],[s*.345,.788,-.065]],.069);
    tuft(milk,[[s*.139,.847,-.092],[s*.203,.81,-.093],[s*.257,.754,-.074]],.052);
    cord(ink,[[s*.081,.985,-.217],[s*.135,1.018,-.196],[s*.188,.991,-.159]],.006);
    cord(ink,[[0,.867,-.222],[s*.064,.84,-.215],[s*.122,.858,-.193]],.005);
    for(let j=0;j<2;j++)cord(ink,[[s*.046,.92,-.247],[s*.124,.924-j*.019,-.239],[s*.224,.922-j*.052,-.217]],.0034);
  }
  oval(peach,.116,.928,-.196,.053,.071,.014,1);
  oval(mint,0,.92,-.226,.059,.048,.026,1);
  for(const s of [-1,1])oval(mint,.032*s,.94,-.233,.022,.045,.018,1,-s*.54);
  // Striped party hat tilted to the cat's left.
  const hat=Array.from({length:6},(_,i)=>[-.052-i*.034,1.1+i*.065,-.087+i*.012,.164-i*.029,.151-i*.027]);
  for(let i=0;i<5;i++)sweep(i%2?mint:violet,hat.slice(i,i+2),1,16);
  oval(violet,-.226,1.441,-.025,.039,.041,.039,1);
  const roll=[[0,.857,-.224],[.059,.821,-.272],[.128,.776,-.327]];
  cord(violet,roll,.023);
  for(let j=1;j<=4;j++){
    const t=j/5;
    oval(gold,.128*t,.857-.081*t,-.224-.103*t,.021,.024,.009,1,.48);
  }
  cord(pink,Array.from({length:19},(_,i)=>[.13+.034*(1-i/20)*Math.cos(i*.62),.777+.034*(1-i/20)*Math.sin(i*.62),-.349]),.006,1,21);
}
