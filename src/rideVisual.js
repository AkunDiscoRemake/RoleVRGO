import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { play } from './assets.js';

const accents = {luna:0xff92d2,cometa:0x4afaff,arraia:0x968cff,fenix:0xff973e,gatao:0xffb64c,tigre:0xff6538,pantera:0x39fbff,skate:0xff49ce,nuvem:0x91dcff,dragao:0x66ffbc};
const ink=0x231c49, cream=0xffefd1, gold=0xffbd42, ice=0x53efff;

// One vertex-coloured batch per moving joint. Only the rider emits audio.
export function buildRig(m,local=false){
  const root=new T.Group(), batches=new Map(), legs=[], wings=[];
  const tint=accents[m.id], dragon=m.kind==='dragon';
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const clock={value:0}, glow={value:new T.Color(tint)};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.rideTime=clock;
    shader.uniforms.rideTint=glow;
    shader.fragmentShader='uniform float rideTime; uniform vec3 rideTint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim = 1.0 - abs(dot(normal,normalize(vViewPosition)));
      outgoingLight += rideTint * rim*rim * (.24 + .10*sin(rideTime*3.));
      #include <opaque_fragment>`);
  };
  function joint(parent,x,y,z){
    const obj=new T.Group(); parent.add(obj); obj.position.set(x,y,z);
    batches.set(obj,[]);return obj;
  }
  const body=joint(root,0,0,0);
  function part(parent,k,x,y,z,w,h,d,rz=0,rx=0,shape='oval'){
    const g=shape==='deck'?new RoundedBoxGeometry(w,h,d,1,.055):
      shape==='tip'?new T.CylinderGeometry(.065,.5,1,9).scale(w,h,d):
      new T.SphereGeometry(.5,12,8).scale(w,h,d);
    g.rotateX(rx).rotateZ(rz).translate(x,y,z);
    const geo=g, c=new T.Color(k);
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
    const rgb=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
    batches.get(parent).push(geo);
  }
  const sides=[-1,1];
  function eyes(parent,y,z,spacing,color){
    for(const a of sides){
      const x=a*spacing;
      part(parent,ink,x,y,z,.148,.184,.085);
      part(parent,color,x,y-.025,z-.021,.116,.116,.055);
      part(parent,m.look?.laser?ice:ink,x,y+.006,z-.044,.071,.115,.025);
      part(parent,0xffffff,x-.025,y+.042,z-.06,.043,.043,.015);
    }
  }
  let head,tail,orbit;
  const rabbit=m.id==='luna', phoenix=m.id==='fenix';
  if(m.kind==='disc'){
    orbit=joint(body,0,.15,0);
    part(body,ink,0,.145,0,1.21,.25,1.21);
    part(body,ice,0,.155,0,1.25,.092,1.25);
    part(body,0xac60f5,0,.233,0,.96,.116,.96);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      part(orbit,i%2?gold:ice,.667*Math.sin(a),0,.667*Math.cos(a),.089,.089,.089);
    }
  }else if(m.kind==='ray'){
    part(body,0x4150bd,0,.323,0,1.3,.445,1.69);
    part(body,0xa6faff,0,.232,0,1.16,.289,1.64);
    eyes(body,.351,-.772,.217,ice);
    for(const a of sides){
      const wing=joint(body,a*.36,.339,0);wings.push({wing,a});
      for(let i=0;i<6;i++){
        part(wing,i%2?0x4ad0ee:0x6672ff,a*(.13+i*.18),0,i*.09,.52,.16-i*.014,1.29-i*.19);
        part(wing,cream,a*(.14+i*.18),.07,i*.09,.081,.055,.083);
      }
      part(body,ice,a*.365,.343,-.739,.146,.121,.52,-a*.22,.28);
    }
    tail=joint(body,0,.3,.61);
    part(tail,ink,0,0,.48,.08,.07,1.28);
    part(tail,ice,0,0,1.07,.128,.113,.3);
  }else if(m.kind==='skate'){
    part(body,ink,0,.115,0,.49,.09,1.29,0,0,'deck');
    for(const a of sides){
      part(body,ice,a*.238,.121,0,.035,.044,1.19,0,0,'deck');
      part(body,tint,0,.164,a*.535,.49,.085,.32,0,a*-.29,'deck');
      for(const b of sides){
        part(body,ink,a*.206,.074,b*.44,.14,.15,.15);
        part(body,ice,a*.257,.074,b*.44,.058,.122,.122);
        part(body,tint,a*.284,.074,b*.44,.022,.067,.067);
        part(body,gold,a*.065,.164,b*.31,.035,.01,.19,0,0,'deck');
      }
    }
  }else if(m.kind==='cloud'){
    part(body,0x9690fa,0,.16,0,1.54,.34,1.32);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      part(body,i%2?0xfffaff:0xd6f3ff,.55*Math.sin(a),.265,.49*Math.cos(a),.62,.42+.09*(i%2),.6);
    }
    part(body,0xffffff,0,.32,0,1.28,.35,1.22);
    eyes(body,.29,-.773,.124,0x8b75de);
    for(const a of sides){
      part(body,0xff98b2,a*.226,.22,-.713,.118,.055,.082);
      part(body,gold,a*.66,.49,0,.155,.32,.16,-a*.43,0,'tip');
    }
  }else{
    const fur=phoenix?0xff5932:dragon?0x24b78e:m.look.fur, bib=dragon?0xffde91:m.look.fur2;
    const stripe=phoenix?gold:dragon?0x166486:m.id==='pantera'?ice:m.id==='tigre'?0x432544:0xc87a48;
    body.scale.setScalar(dragon?.84:m.scale/1.9);
    part(body,fur,0,.914,0,.89,.77,1.75);
    part(body,bib,0,.745,-.14,.78,.53,1.38);
    part(body,fur,0,1.055,-.65,.73,.85,.7,0,-.52);
    part(body,ink,0,1.199,.025,.86,.176,.78,0,0,'deck');
    part(body,gold,0,1.25,.025,.88,.045,.71,0,0,'deck');
    part(body,0xb84965,0,1.279,.025,.8,.08,.68,0,0,'deck');
    head=joint(body,0,1.34,-.956);
    part(head,fur,0,0,0,.93,.79,.83);
    eyes(head,.043,-.375,.186,dragon?gold:m.look.eyes);
    for(const a of sides){
      part(head,bib,a*.095,-.119,-.381,.28,.208,.168);
      if(rabbit){
        part(head,fur,a*.224,.553,0,.224,.858,.196,-a*.22);
        part(head,0xff88b9,a*.224,.553,-.051,.146,.736,.127,-a*.22);
      }else if(phoenix){
        part(head,gold,a*.16,.36,.11,.165,.49,.19,-a*.32,.79);
      }else part(head,dragon?gold:fur,a*.29,.352,.013,.308,dragon?.54:.36,.246,-a*.32,.25,'tip');
      if(!dragon&&!rabbit)part(head,0xff95a9,a*.29,.362,-.052,.18,.246,.117,-a*.32,.25,'tip');
      part(head,stripe,a*.374,-.04,-.128,.183,.054,.234,a*.28);
      for(let i=0;i<3;i++)part(body,stripe,a*.409,.957,-.285+i*.284,.064,.38,.105,0,-.32);
      for(const b of sides){
        const leg=joint(body,a*.266,.81,b*.541);
        legs.push({leg,phase:a*b,front:b<0});
        part(leg,fur,0,-.262,0,.331,.811,.41);
        part(leg,stripe,0,-.562,0,.285,.15,.324);
        part(leg,bib,0,-.687,-.06,.312,.247,.41);
        for(const toe of sides)part(leg,cream,toe*.059,-.713,-.217,.11,.107,.107);
      }
      if(dragon){
        const wing=joint(body,a*.386,1.07,0); wings.push({wing,a});
        for(let i=0;i<4;i++)part(wing,phoenix?(i%2?gold:0xff522c):i%2?0x43ddd0:0x328ab7,a*(.73-i*.108),0,-.24+i*.235,1.56-i*.216,.099,.43,0,.14);
        part(wing,ink,a*.684,.037,-.375,1.56,.124,.149);
        part(wing,gold,a*1.39,.06,-.372,.216,.22,.216);
      }
    }
    part(head,dragon?ink:0xf46a8d,0,-.064,-.478,.13,.082,.076);
    part(body,gold,0,1.04,-1.007,.155,.18,.09);
    tail=joint(body,0,.99,.694);
    if(rabbit)part(tail,cream,0,.08,.12,.46,.45,.46);
    else if(phoenix){
      part(head,gold,0,-.125,-.51,.288,.194,.356);
      for(let i=-2;i<=2;i++)part(tail,i%2?gold:0xff633a,i*.14,.19,.531,.251,.184,1.34,0,-.33);
    }else{
    const arc=new T.CatmullRomCurve3([
      new T.Vector3(0,0,0),new T.Vector3(0,.02,.42),
      new T.Vector3(.055,.26,.82),new T.Vector3(0,.54,1.03)
    ]);
    const tube=new T.TubeGeometry(arc,24,.092,8,false);
    const colors=[];
    for(let i=0;i<tube.attributes.position.count;i++){
      const u=tube.attributes.uv.getX(i);
      const band=u>.86?bib:u>.24&&Math.floor(u*9)%2===0?stripe:fur;
      colors.push(...new T.Color(band).toArray());
    }
    tube.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    batches.get(tail).push(tube);
    part(tail,bib,0,.54,1.03,.184,.184,.184);
    }
  }
  for(const [node,parts] of batches){
    node.add(new T.Mesh(mergeGeometries(parts),mat));
    for(const g of parts)g.dispose();
  }
  const positions=new T.BufferAttribute(new Float32Array(18*3),3);
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',positions),
    new T.PointsMaterial({color:tint,size:.052,transparent:true,opacity:.86,depthWrite:false}));
  dust.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.5,1.5),2);
  root.add(dust);dust.visible=false;
  let phase=0,sound=0,wasAir=false;
  let trail=null;
  return {root,trail(color){trail=color;},update(dt,sp,air){
    const t=clock.value+=dt, run=Math.min(1,sp/6);
    phase+=dt*(3+sp*1.45)*Math.min(1,sp);
    const stride=Math.sin(phase);
    for(const {leg,phase:sign,front} of legs){
      leg.rotation.x=air?(front?.59:-.53):sign*stride*.65*run;
      leg.position.y=.81+(air?0:Math.max(0,sign*Math.cos(phase))*.105*run);
    }
    if(orbit)orbit.rotation.y=t*(1+run*3);
    if(head){
      head.rotation.y=.1*Math.sin(t*1.8);
      head.rotation.x=.044*Math.sin(t*3)+.066*stride*run;
      tail.rotation.y=.4*Math.sin(t*3.3);
      tail.rotation.x=.16*Math.cos(phase+t);
      body.position.y=.038*Math.abs(stride)*run;
      for(const {wing,a} of wings)wing.rotation.z=a*(.22+Math.sin(t*(air?8:3))*(air?.64:.21));
    }else if(m.fly){
      body.position.y=.036*Math.sin(t*2.8);
      if(tail)tail.rotation.y=.31*Math.sin(t*3);
      for(const {wing,a} of wings)wing.rotation.z=a*.27*Math.sin(t*4);
    }
    else body.rotation.z=.058*run*Math.sin(t*4);
    dust.visible=run>.1||air;
    if(dust.visible){
      if(trail==='rainbow')dust.material.color.setHSL(t*.32%1,.92,.63);
      else dust.material.color.setHex(trail||tint);
      glow.value.copy(dust.material.color);
      for(let i=0;i<positions.count;i++){
        const v=(i/positions.count+t*.98)%1;
        positions.setXYZ(i,(i%2?1:-1)*(.21+.23*v),.063+v*(.2+.13*Math.sin(i*8))+(air?.31:0),.57+v*(.64+run*1.23));
      }
      positions.needsUpdate=true;
    }
    if(local){
      sound-=dt;
      if(air!==wasAir){play(air?'cloth':'thud',.32);wasAir=air;sound=.25;}
      if(sound<=0&&run>.16){
        if(air||m.fly){play(dragon?'cloth':'bite',.13,0,dragon?.75:1.6);sound=dragon?.78:1.55;}
        else if(head){play('step_grass',.23,0,m.id==='tigre'?.72:1);sound=.34-.16*run;}
        else{play('step_stone',.105,0,1.55);sound=.39;}
      }
    }
  },dispose(){
    root.removeFromParent();root.traverse(o=>o.geometry?.dispose());mat.dispose();dust.material.dispose();
  }};
}
