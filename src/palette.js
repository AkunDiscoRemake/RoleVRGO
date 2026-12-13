import * as T from 'three';

// Horizonte, zênite, copa, flores, água. Cores em sRGB.
const swatches = {
  village:'ffdfbb 44bafa ff7799 ffd15e 25cdd5', forest:'87ffdc 238cbc 23c991 ffd769 1ebabe',
  mine:'58407a 211943 b983ff 5fffea 5960db', desert:'ffdf86 ff946a 7bcc53 ff9358 33cecb',
  snow:'dafafa 508aff c2edff 758bfa 62c6ff', arena:'ffbcaa f45193 ff665b ffdf76 996aff',
  castle:'ffd8fa 8672ed d87cdf ffc265 62cbea', city:'b4f3ff 6682ef 43dacf ff947e 448cef',
  island:'87ffe3 18aded 9de454 ffc369 14c4cc', training:'ffd998 59cfce 65d896 ff846c 47c8ef',
  aero:'cdffeb 299dff 72e639 49ddec 289efa', dark:'482398 1a104b 5540ef ff479f 5420bc',
  pool:'b2ecec 57b3ce 46dbc1 ffc994 38bdd6', nuke:'b6ce9c 596487 a4ce55 ff955b 5db898',
  sky:'ffcee1 a582ff f998cd fff1be 92cbff', volcano:'ff9664 672257 ff4959 ffc058 ff6945',
  neon:'5628aa 18144c f635b2 3fffee 515dfb', track:'ffe3ab 58badd 6dd94f ff835d 55c8ee',
  gp:'ffc4b1 7754ce f76295 55f6df 4374ee', moon:'332c63 100d32 9984fa ffe380 767cec',
  golf:'bffff9 5aabfd 38d59d ffea86 41bedb', food:'ffedbc ff96be ff799d 87edcf 7fcdff',
  aurora:'a2f9dd 6157cc a486ff 66ffdf 51c9e9', home:'ffe6c8 9b97ff f98cb5 ffd479 52d4dc'
};
export const themes = {};
for (const id of Object.keys(swatches)) themes[id] = swatches[id].split(' ').map(x => parseInt(x,16));

// Pequenas superfícies de revolução indexadas. O lote usa os limites originais
// para colisões e a posição original do pé de cada planta.
const cache = new WeakMap();
export function garden(key, raw, theme, variant) {
  if (!theme || !/^(nature\/(tree_|plant_bush|flower_)|town\/tree|castle\/tree-|holiday\/tree-snow|plat\/tree-|pirate\/palm)/.test(key)) return raw;
  let set = cache.get(raw);
  if (!set) cache.set(raw,set = new Map());
  const token = theme[2] + ':' + theme[3] + ':' + variant;
  if (set.has(token)) return set.get(token);
  const b=raw.b, h=b[4]-b[1], w=(b[3]-b[0])/2, d=(b[5]-b[2])/2;
  const pos=[], nrm=[], col=[], idx=[];
  function oval(x,y,z,rx,ry,rz,hex,tilt=0,segments=7) {
    const base=pos.length/3, cos=Math.cos(tilt), sin=Math.sin(tilt);
    const rows=[[0,-1],[.76,-.75],[1,0],[.76,.75],[0,1]];
    if(key.includes('flower')){
      rows.splice(3,1);rows.splice(1,1);segments=4;
    }
    for(let j=0;j<rows.length;j++) for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments, u=Math.cos(a), v=Math.sin(a);
      const [r,t]=rows[j], X=u*r*rx, Y=t*ry;
      pos.push((x+X*cos-Y*sin)*w,b[1]+(y+Y*cos+X*sin)*h,(z+v*r*rz)*d);
      const nx=u*r/(rx*w),ny=t/(ry*h),nz=v*r/(rz*d), k=127/Math.hypot(nx,ny,nz);
      nrm.push((nx*cos-ny*sin)*k,(ny*cos+nx*sin)*k,nz*k);
      const lift=(t+1)*.07;
      for(const c of [hex>>16,hex>>8&255,hex&255]) col.push(Math.min(255,255*((c/255)*(.77+.09*t)+lift)));
      if(j){
        const p=base+j*segments+i,q=base+j*segments+(i+1)%segments;
        if(j>1)idx.push(p-segments,p,q-segments);
        if(j<rows.length-1)idx.push(q-segments,p,q);
      }
    }
  }
  const leaf=variant===2?theme[3]:theme[2], bark=0x904976;
  if(key.includes('flower')){
    oval(0,.36,0,.14,.42,.14,0x31bc98,0,4);
    for(let i=0;i<5;i++)oval(.57*Math.cos(i*1.257),.78+.13*Math.sin(i*1.257),0,.39,.1,.42,leaf,0,5);
    oval(0,.78,0,.41,.12,.54,0xffda46);
  }else if(key.includes('bush')){
    oval(-.3,.39,0,.7,.45,.87,leaf); oval(.38,.48,0,.59,.52,.8,theme[2]);
  }else{
    oval(0,.32,0,.16,.43,.16,bark,0,6);
    if(/palm/.test(key)){
      for(let i=0;i<6;i++)oval(.52*Math.cos(i*1.047),.83+i%2*.08,.52*Math.sin(i*1.047),.48,.08,.48,i%2?leaf:0x52da85,0,6);
    }else if(/pine|snow/i.test(key)){
      for(let i=0;i<3;i++)oval(0,.38+i*.21,0,1-i*.21,.205,1-i*.21,i===2?0xfff6ff:leaf);
    }else{
      oval(0,.71,0,.78,.29,.81,leaf);
      for(const s of [-1,1]){
        oval(s*.65,.58+s*.06,0,.39,.147,.55,leaf);
        oval(s*.46,.76,.61,.115,.04,.115,0xffedb9,0,5);
      }
    }
  }
  const out={b,pos:new Float32Array(pos),nrm:new Int8Array(nrm),col:new Uint8Array(col),idx:new Uint16Array(idx),v:pos.length/3,i:idx.length};
  set.set(token,out); return out;
}

// Panorama distante, em um único lote, com picos em dois planos.
export function skyline(){
  const p=[],c=[],idx=[];
  for(let i=0;i<41;i++){
    const a=i*2.4,r=i%2?228:185, h=32+49*(.5+.5*Math.sin(i*78.23)), width=24+i%5*4;
    const start=p.length/3;
    for(let j=0;j<5;j++)for(let k=0;k<8;k++){
      const t=k*Math.PI/4, radius=width*[1,.94,.54,.28,0][j];
      p.push(Math.cos(a)*r+Math.cos(t)*radius,[-75,0,h*.64,h*.92,h][j],Math.sin(a)*r+Math.sin(t)*radius);
      const f=(i%2?.85:.56)+.12*Math.sin(t);
      c.push(j>=3?1:f*.79,j>=3?.98:f,j>=3?1:f*1.22);
      const u=start+j*8+k,v=start+j*8+(k+1)%8;
      if(j)idx.push(u-8,u,v-8,v-8,u,v);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,depthWrite:false}));
  m.renderOrder=-5;return m;
}
