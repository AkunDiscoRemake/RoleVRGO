import * as T from 'three'
import {costumeMesh} from './costumeMesh.js'
const fur=[69,64,96],deep=[37,32,60],gold=[255,213,9],lemon=[255,244,65],milk=[255,251,216],violet=[156,139,216]
function star(x,y,z,r){
 const shape=new T.Shape()
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5,d=j%2?r*.425:r
  shape[j?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d)
 }
 shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:.005,bevelSize:r*.038,bevelThickness:.002,bevelSegments:1}).translate(x,y,z)
}
export function nightPaw(side){
 const g=new T.SphereGeometry(.091,24,16),v=g.attributes.position,c=[]
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),a=Math.atan2(x,y)
  c.push(...(!side&&v.getZ(i)<0&&Math.hypot(x,y)<.039+.019*Math.cos(5*a)?lemon:fur))
 }
 g.setAttribute('color',new T.Uint8BufferAttribute(c,3,true));return g
}
export function nightCat(b,neck,tracked){
 const {add,oval,loft,sweep,cord,tuft}=costumeMesh(b,neck)
 loft(fur,[[.34,.149,.105],[.44,.145,.121],[.56,.143,.113],[.674,.18,.126],[.773,.117,.09]])
 loft(fur,[[.789,.109,.108],[.831,.2,.16],[.939,.247,.198],[1.046,.253,.194],[1.126,.216,.164],[1.166,.129,.112]],1,neck,24)
 loft(gold,[[.708,.167,.131],[.737,.183,.143],[.784,.172,.137],[.799,.141,.116]],0)
 loft(gold,[[.568,.149,.121],[.621,.162,.125]],0)
 add(star(0,.595,-.131,.025),milk)
 for(const s of [-1,1]){
  const x=s*.083,p=s<0?2:3,pivot=[x,.35,0]
  loft(gold,[[.072,.093,.114,x],[.12,.091,.115,x],[.255,.077,.091,x],[.363,.082,.099,x],[.397,.089,.104,x]],p,pivot,16)
  oval(fur,x,.052,-.018,.098,.054,.122,p,0,pivot,14)
  for(let j=-1;j<=1;j++)oval(fur,x+j*.048,.036,-.111,.038,.035,.046,p,0,pivot)
  add(star(x,.296,-.106,.052),milk,p,pivot)
  const spiral=Array.from({length:17},(_,j)=>[x+Math.sin(j*.54)*j*.003,.204+Math.cos(j*.54)*j*.0026,-.11])
  add(new T.TubeGeometry(new T.CatmullRomCurve3(spiral.map(v=>new T.Vector3(...v))),20,.003,5),milk,p,pivot)
  const digits=s>0?['abged','abcdef']:['abged','abc']
  const seg={a:[0,1,1,1],b:[1,1,1,0],c:[1,0,1,-1],d:[1,-1,0,-1],e:[0,-1,0,0],f:[0,0,0,1],g:[0,0,1,0]}
  digits.forEach((d,j)=>{for(const key of d){
   const [u,v,U,V]=seg[key]
   add(new T.BoxGeometry(u===U?.005:.028,v===V?.005:.021,.005).translate(x-(j-.5)*.043-(u+U-1)*.012,.128+(v+V)*.009,-.119),milk,p,pivot)
  }})
  sweep(fur,[[s*.129,1.087,0,.106,.075],[s*.189,1.185,.015,.085,.062],[s*.251,1.314,.022,.005,.007]])
  tuft(violet,[[s*.16,1.115,-.067],[s*.193,1.18,-.055],[s*.237,1.281,-.002]],.044)
  for(let j=0;j<2;j++){
   tuft(fur,[[s*.141,.964-j*.067,0],[s*.257,.945-j*.059,-.015],[s*.357,1.013-j*.151,-.009]],.069)
   tuft(fur,[[s*.063,.722-j*.049,0],[s*.161,.695-j*.052,0],[s*.236,.706-j*.088,0]],.055,0)
  }
  cord(deep,[[s*.249,1.31,.023],[s*.303,1.258,.015],[s*.345,1.214,0]],.004)
  add(star(s*.345,1.209,-.005,.046),lemon,1)
  oval(deep,s*.098,.988,-.173,.084,.099,.031,1,-s*.31)
  oval(milk,s*.098,.986,-.182,.076,.089,.029,1,-s*.31)
  add(star(s*.096,.976,-.218,.065),deep,1)
  add(star(s*.096,.976,-.223,.053),lemon,1)
  oval([46,63,126],s*.062,1.108,-.166,.032,.021,.014,1,-s*.35)
  tuft(gold,[[s*.095,.71,.055],[s*.179,.65,.097],[s*.304,.571,.152]],.052,0)
  tuft(gold,[[s*.104,.447,.01],[s*.14,.405,.004],[s*.208,.413,.002]],.033,0)
  if(!tracked){
   oval(fur,s*.32,.566,-.08,.09,.086,.091)
   if(s>0)add(star(.32,.562,-.172,.044),lemon)
  }
 }
 oval(deep,0,.857,-.159,.084,.042,.03,1)
 oval([58,113,193],0,.846,-.178,.058,.023,.018,1)
 for(const s of [-1,1])cord(fur,[[0,.887,-.188],[s*.046,.872,-.197],[s*.105,.883,-.172]],.012)
 sweep([fur,fur,fur,gold,gold,fur,fur,fur],[[0,.407,.08,.039,.038],[.119,.238,.19,.054,.063],[.228,.146,.243,.061,.061],[.304,.134,.251,.062,.061],[.372,.151,.256,.062,.061],[.456,.237,.25,.058,.063],[.465,.393,.204,.053,.049],[.463,.428,.201,.012,.015]].map(([x,...row])=>[-x,...row]),4,12)
 cord(deep,[[.341,.126,.25],[.426,.046,.241],[.476,.08,.235],[.46,.134,.229],[.529,.17,.227]].map(([x,...row])=>[-x,...row]),.004,4,14)
 add(star(-.531,.172,.221,.062),lemon,4)
}
