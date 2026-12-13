import * as T from 'three';

const pieces=[];
export async function loadFisher(response){
  const buffer=await response.arrayBuffer(), data=new DataView(buffer);
  const batch=[];
  for(let off=0;off<data.byteLength;){
    const count=data.getUint16(off,true), indices=data.getUint16(off+2,true);
    const part=data.getUint8(off+4), color=Array.from(new Uint8Array(buffer,off+5,3));
    off+=8;
    const pos=[],norm=[],uv=[];
    for(let i=0;i<count;i++,off+=32){
      for(let j=0;j<3;j++){
        pos.push(data.getFloat32(off+4*j,true));
        norm.push(data.getFloat32(off+12+4*j,true));
      }
      uv.push(data.getFloat32(off+24,true),data.getFloat32(off+28,true));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(buffer,off,indices),1));
    off+=indices*2;
    batch.push({part,color,geo,uv});
  }
  if(batch.length!==73)throw Error('Modelo de Pescador incompleto');
  pieces.splice(0,pieces.length,...batch);
}

let atlas;
export function fisherAtlas(){
  if(atlas)return atlas;
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
  const ctx=sheet.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,1024);
  atlas=new T.CanvasTexture(sheet);atlas.flipY=false;
  for(let i=0;i<3;i++){
    const image=new Image();
    image.onload=()=>{ctx.clearRect((i%2)*512,Math.floor(i/2)*512,512,512);ctx.drawImage(image,(i%2)*512,Math.floor(i/2)*512,512,512);atlas.needsUpdate=true;};
    image.src='assets/fisher-'+i+'.png';
  }
  return atlas;
}
export function addFisher(b,tracked){
  const pivots=[[0,0,0],[0,.94,0],[-.093,.48,0],[.093,.48,0],[0,.48,.11]];
  if(!pieces.length)return false;
  b.uv=[];
  for(const p of pieces){
    if(tracked && p.part===5)continue;
    const part=p.part===5?0:p.part;
    b.add(p.geo,p.color,part,pivots[part],part===4?'tail':undefined);
    b.uv.push(...p.uv);
  }
  return true;
}
