import * as T from 'three'

// Bake each actor or city block into one vertex-painted mesh.
function atelier(){
 const p=[],n=[],c=[],ix=[]
 function put(g,col,x,y,z,a=0,b=0){
  g.rotateZ(a).rotateY(b).translate(x,y,z)
  const base=p.length/3
  p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++)c.push(col>>16,col>>8&255,col&255)
  if(g.index)for(const i of g.index.array)ix.push(i+base)
  else for(let i=0;i<g.attributes.position.count;i++)ix.push(base+i)
 }
 const box=(k,x,y,z,w,h,d,a,b)=>put(new T.BoxGeometry(w,h,d),k,x,y,z,a,b)
 const taper=(k,x,y,z,r,t,h,a,d=1)=>put(new T.CylinderGeometry(t,r,h,12).scale(1,1,d),k,x,y,z,a)
 function finish(){
  const g=new T.BufferGeometry()
  for(const [key,data] of [['position',p],['normal',n]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(c),3,true))
  g.setIndex(ix);return g
 }
 return {box,taper,put,finish}
}
const ink=0x392333,gold=0xf3ad50,light=0xffefac
export {figure} from './yorkCast.js'

export function city(w){
 const {box,taper,put,finish}=atelier()
 const stone=0x915444,roof=0x603646,cream=0xffcf91
 box(stone,0,-.16,0,64,.32,64)
 for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
  const x=i*4,z=j*4
  if(Math.hypot(x,z)<12||Math.abs(x)<5||Math.abs(z)<5)
   box((i+j)&1?0xb47252:0xc4825e,x,.009,z,3.94,.018,3.94)
 }
 for(const r of [3,10,11.3])put(new T.RingGeometry(r,r+.13,64).rotateX(-Math.PI/2),gold,0,.03,0)
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6
  box(light,10.7*Math.sin(a),.032,10.7*Math.cos(a),.56,.012,.56,0,a+.785)
 }
 for(const s of [-1,1])for(let j=-3;j<=3;j++){
  const x=s*(j%2?20:21),z=j*8,h=7+((j+4)*7+s)%5
  w?.addBoxC(x,0,z,8,h,7.6)
  box(j%2?stone:0xbd7247,x,h/2,z,8,h,7.6)
  for(const y of [.42,3.7,h])box(cream,x,y,z,8.38,.23,7.85)
  box(roof,x,h+.77,z,8.6,1.6,8)
  for(let k=-1;k<=1;k++){
   for(let y=2;y<h-1;y+=3){
    box(ink,x-s*4.05,y,z+k*2.31,.16,2,1.43)
    box(light,x-s*4.15,y,z+k*2.31,.08,1.76,1.19)
    box(roof,x-s*4.21,y,z+k*2.31,.08,1.84,.095)
    box(roof,x-s*4.21,y+.29,z+k*2.31,.08,.095,1.29)
   }
   box(k?cream:roof,x-s*4.55,3.27,z+k*2.15,1.51,.19,2.16,0)
  }
 }
 for(const s of [-1,1])for(const z of [-14,0,14]){
  const x=s*13
  taper(ink,x,2,z,.14,.08,4)
  taper(gold,x,.32,z,.39,.24,.64)
  taper(light,x,4,z,.27,.43,.85)
  taper(roof,x,4.65,z,.57,0,.55)
  w?.addBoxC(x,0,z,.45,4,.45)
 }
 for(const s of [-1,1])for(let j=-3;j<=3;j++){
  if(!j&&s>0)continue
  const x=j*8,z=s*23,h=j?8+Math.abs(j)*1.4:16
  box(roof,x,h/2,z,7.95,h,6)
  w?.addBoxC(x,0,z,8,h,6)
  taper(stone,x,h+1.9,z,5.5,0,4)
  for(const k of [-1,0,1])for(let y=2;y<h-2;y+=3)
   box(light,x+k*2.2,y,z-s*3.03,1,1.95,.1)
 }
 put(new T.CircleGeometry(3,48),light,0,12,-19.89)
 put(new T.TorusGeometry(3,.19,6,48),gold,0,12,-19.84)
 for(let j=0;j<12;j++)box(roof,2.55*Math.sin(j*.5236),12+2.55*Math.cos(j*.5236),-19.8,.12,.46,.1,-j*.5236)
 box(ink,0,13,-19.7,.16,2.24,.15)
 box(ink,.64,12.37,-19.68,.18,1.66,.15,-1.047)
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const x=s*(4+j*2.65)
   taper(cream,x,3,-17,.56,.41,6)
   taper(gold,x,6,-17,.75,.81,.42)
   w?.addBoxC(x,0,-17,1,6,1)
  }
  box(roof,s*8,6.64,-17,10,.87,2)
  box(gold,s*8,7.13,-17,10.21,.14,2.2)
  box(0xa52042,s*6.65,4.4,-16.45,1.85,3.8,.09)
  box(gold,s*6.65,4.6,-16.36,.92,.92,.1,.785)
 }
 put(new T.TorusGeometry(4,.46,8,32,Math.PI),cream,0,6,-17)
 return finish()
}
