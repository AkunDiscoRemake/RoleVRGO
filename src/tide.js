import * as T from 'three';
import {MAPS,MAP_ORDER,PORTAL_COLORS,MAP_ICONS} from './maps.js';
import {net} from './net.js';
import {S} from './state.js';
import {emit} from './util.js';
import {play,chime} from './assets.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const CAP=25000000;
const islands=[
 ['Recife Solar',0,-52,0xff713b,'skeleton','Brasa','Explosão'],
 ['Baía de Vidro',52,0,0x53dfff,'ghost','Geada','Congelar'],
 ['Bosque Celeste',-52,0,0x62efac,'vampire','Seiva','Drenar'],
 ['Coroa da Noite',0,52,0xbd72ff,'darkknight','Trovão','Tempestade']
];
const blades=[['Sabre de Sal',0,0xbffaff],['Lua de Cobre',8,0xff964b],['Corte Boreal',25,0x58f0cb],['Eclipse',60,0xd98aff]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const port=p=>Math.hypot(p.x,p.z)<16;
const money=n=>n.toLocaleString('pt-BR');
const clamp=(n,max)=>Math.min(max,Math.max(0,Math.floor(Number(n)||0)));
const owned=(d,i)=>!!(d.fruits&(1<<i));
function build(w,E){
 w.heightFn=(x,z)=>{
  let h=17-Math.hypot(x,z);
  for(const [,u,v] of islands)h=Math.max(h,21-Math.hypot(x-u,z-v)+1.3*Math.sin(x*.3+z*.24));
  if(Math.max(Math.abs(x),Math.abs(z))<48)h=Math.max(h,4.5-Math.min(Math.abs(x),Math.abs(z)));
  return Math.max(-5,Math.min(2,h*.43));
 };
 w.buildGround(144,(x,z,h,c)=>{
  const dark=z>27,green=x< -25;
  const hue=h<0?[32,127,171]:h<1.4?[255,207,133]:dark?[119,87,163]:green?[57,181,113]:x>25?[132,207,223]:[120,206,131];
  for(let i=0;i<3;i++)c[i]=hue[i]*(.95+.04*Math.cos(x*.35+z*.31)*Math.sin(z*.55-x*.27));
 });
 w.addWater(-.35,0x128ac4,3);E.portal('village',7,7);
 E.sign('PORTO LIVRE · SAFE',0,5,5);
 for(const s of [-1,1]){
  w.put('pirate/tower-complete-small',s*10,4,{s:1.55,col:'box',cs:.6});
  w.put('pirate/flag-pirate-high',s*4,-4,{s:1.5});
  w.put('pirate/cannon',s*7,3,{s:1.4,ry:s*1.3});
  for(let j=0;j<4;j++)w.put('pirate/barrel',s*(6+j),-5,{s:.68});
  w.put('pirate/structure-roof',s*8,-7,{s:1.45});
  w.put('pirate/ship-pirate-large',s*27,s*22,{s:1.6,abs:-1,ry:s*1.1});
 }
 islands.forEach(([name,x,z,col,type,fruit],i)=>{
  const u=x/52,v=z/52;
  E.sign(name+' · '+fruit,u*12,4,v*12);
  E.sign('◆ '+fruit,u*37,5,v*37);
  E.lamp(u*37,3,v*37,col);
  const tint=new T.Color(col).toArray();
  for(const side of [-1,1]){
   const X=u*37+v*side*2.6,Z=v*37-u*side*2.6;
   w.put('pirate/flag-pirate-high',X,Z,{s:1.45,tint,ry:i*1.57});
   w.put('pirate/cannon',x+v*side*5,z-u*side*5,{s:1.45,ry:i*1.57});
   for(let j=0;j<4;j++){
    const a=side*(.5+j*.44),h=15*Math.cos(a),k=15*Math.sin(a);
    w.put(['pirate/palm-detailed-bend','space/rock_crystalsLargeA','nature/tree_fat','grave/pine-crooked'][i],
     x+u*h+v*k,z+v*h-u*k,{s:[2.2,8,6,4][i]*(1+.19*(j%2)),ry:a,tint:i===2?[.77,1.2,.9]:tint});
   }
  }
  for(let j=0;j<32;j++){
    const a=j*2.4,l=5+(j*7%11);
    w.put('pirate/patch-grass-foliage',x+l*Math.cos(a),z+l*Math.sin(a),{s:.49,detail:true,ry:a,tint});
  }
  w.put('pirate/tower-watch',x+u*14,z+v*14,{s:1.5,col:'box',cs:.75});
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8,X=x+Math.cos(a)*16,Z=z+Math.sin(a)*16;
   if(Math.abs(X*u+Z*v-36)<3)continue;
   w.put(j%3?'pirate/palm-bend':'pirate/rocks-a',X,Z,{s:1.4+(j%4)*.31,ry:a,tint:new T.Color(col).lerp(new T.Color(0xffffff),.58).toArray()});
   w.put('nature/plant_bushLarge',X*.98,Z*.98,{s:2,detail:true});
  }
  for(const j of [-1,0,1])for(const k of [-1,1])E.enemy(type,x+u*6*k+v*9*j,z+v*6*k-u*9*j);
  E.enemy(['orc','skeleton','zombie','vampire'][i],x,z,true);
  E.chest('tide_'+i,x+10*v,null,z-10*u,1);
  E.spring(u*18+v*2,v*18-u*2,14);
 });
}
function model(add,parts){
 const geo=mergeGeometries(parts.map(([g,c])=>{
   const a=g.index?g.toNonIndexed():g;
   a.deleteAttribute('uv');
   const colors=new Float32Array(a.attributes.position.count*3),rgb=new T.Color(c).toArray();
   for(let i=0;i<colors.length;i+=3)colors.set(rgb,i);
   a.setAttribute('color',new T.BufferAttribute(colors,3));return a;
 }));
 return add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));
}
function fruitModel(add,c){
 const parts=[];
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  parts.push([new T.SphereGeometry(.235,10,8).scale(1,1.4,1).translate(.177*Math.cos(a),0,.177*Math.sin(a)),c]);
 }
 parts.push([new T.SphereGeometry(.14,10,6).scale(1.7,.55,1).rotateZ(.46).translate(.12,.39,0),0x9bff69]);
 const path=Array.from({length:32},(_,i)=>new T.Vector3(.421*Math.cos(i*.35),i*.014-.216,.421*Math.sin(i*.35)));
 parts.push([new T.TubeGeometry(new T.CatmullRomCurve3(path),36,.016,5),0xffefac]);
 return model(add,parts);
}
function after(G,add){
 const d=S.d.tide||(S.d.tide={});
 d.bounty=clamp(d.bounty,CAP);d.kills=clamp(d.kills,1e8);d.fruits=clamp(d.fruits,15);
 d.blade=clamp(d.blade,3);if(d.kills<blades[d.blade][1])d.blade=0;
 d.fruit=clamp(d.fruit,3);if(!owned(d,d.fruit))d.fruit=0;
 const r=G.tide={d,hunt:false,mode:0,cd:[0,0,0,0],locked:0,players:new Map(),last:new Map(),claims:new Map(),pending:new Map(),broadcast:0,seq:0,combo:0,comboEnd:0,spin:0};
 r.orbs=islands.map(a=>fruitModel(add,a[3]));
 r.blade=model(add,[[new T.CylinderGeometry(.004,.067,1.05,5).scale(1,1,.45).translate(0,.69,0),0xffffff],
 [new T.BoxGeometry(.33,.05,.09).translate(0,.163,0),0xffca51],[new T.CylinderGeometry(.035,.036,.33,8),0x472556]]);
 r.arc=add(new T.Mesh(new T.RingGeometry(.84,1,32,1,0,Math.PI*1.45),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false})));
 r.arc.visible=r.blade.visible=false;
 for(const e of G.enemies){
  const tier=islands.findIndex(([,x,z])=>Math.hypot(e.x-x,e.z-z)<20);
  if(tier<0)continue;
  e.tier=tier;e.hp=(e.boss?260:55)+(e.boss?120:26)*tier;
  e.def={...e.def,hp:e.hp,dmg:(e.boss?15:5)+tier*2};
 }
 S.toast('Menu rápido → Maré · Escolha Safe ou Hunting');
}
export function tideKill(G,e){
 const r=G.tide;
 if(!r||e.tier==null||S.sandbox)return;
 const d=r.d;d.kills++;
 const gain=(e.tier+1)*(e.boss?12500:1250)*(r.hunt?2:1);
 const actual=Math.min(CAP-d.bounty,gain);d.bounty+=actual;
 const blade=blades.find(b=>b[1]===d.kills);
 if(blade)S.toast('Nova espada · '+blade[0]);
 if(d.kills%5===0){S.addXp(60);S.addCoins(75);S.toast('Contrato de 5 · +75 moedas e 60 XP');}
 G.fx.text(e.x,e.y+2.6,e.z,'+'+money(actual)+' B', '#ffe168');S.touch();
}
function active(G){return G.tide.hunt&&!port(G.player.pos)&&!G.pending&&S.hp>0;}
function announce(G){
 const r=G.tide;
 if(net.status==='online')net.send('tide',{k:'state',on:active(G),b:r.d.bounty});
 r.sent=active(G);r.broadcast=1;
}
function eligible(G,id){
 const a=G.tide.players.get(id),p=G.remotes.get(id);
 return a?.on&&G.time-a.t<3&&p?.has&&!port(p)&&active(G);
}
const cooldown=[.48,2.6,1.05,8],ranges=[4.8,11,0,8];
function damage(i,fruit,blade){return i===0?21+blade*6:i===3?55:[42,33,29,47][fruit];}
function impact(G,x,y,z,c){
 G.fx.burst(x,y+1,z,c,16,3,.85);G.fx.ring(x,y+.5,z,c,2.8,true,G.camera.quaternion,.38);
}
export function tideCast(G,i){
 const r=G.tide,P=G.player,t=G.time;
 if(!r||![0,1,2,3].includes(i)||G.pending||G.uiOpen||P.frozen||S.hp<=0)return false;
 const d=r.d,p=P.pos;
 if(r.cd[i]>t)return true;
 if(i===1&&!owned(d,d.fruit)){S.toast('Pegue uma fruta brilhante na entrada de uma ilha');return true;}
 if(i===3&&d.kills<5){S.toast('Derrote 5 inimigos para liberar a maré');return true;}
 if(!r.hunt&&P.stamina<12){S.toast('Recupere energia');return true;}
 if(!r.hunt)P.stamina-=12;
 r.cd[i]=t+cooldown[i];
 const yaw=P.headYaw,dx=-Math.sin(yaw),dz=-Math.cos(yaw);
 const c=i===1?islands[d.fruit][3]:i===3?0xffca51:blades[d.blade][2];
 if(i===2){
  P.vel.set(dx*15,Math.max(1.6,P.vel.y),dz*15);P.iframes=Math.max(P.iframes,.27);
  G.fx.burst(p.x,p.y+.45,p.z,c,14,2,.5);play('splash',.55);return true;
 }
 r.combo=t<r.comboEnd?r.combo%3+1:1;r.comboEnd=t+1.65;
 r.cast=i;r.spin=.39;r.arc.material.color.setHex(c);
 P.pulse(.5,70);play(i===0?'punch_heavy':'power',.62);
 if(i===3)impact(G,p.x,p.y,p.z,c);
 const valid=o=>distanceOK(p,o,ranges[i])&&(i===3||((o.x-p.x)*dx+(o.z-p.z)*dz)>-.35);
 const targets=G.enemies.filter(e=>e.state!=='dead'&&valid(e)).sort((a,b)=>dist(p,a)-dist(p,b));
 let count=0;
 for(const e of targets.slice(0,i===0?2:i===3||d.fruit===0?8:d.fruit===3?4:1)){
  const dmg=damage(i,d.fruit,d.blade)+Math.min(22,Math.floor(d.kills/5))+(r.combo===3?12:0);
  e.hp-=dmg;e.flash=.23;count++;
  if(i===1&&d.fruit===1){e.state='hurt';e.st=e.boss?.48:1.8;}
  if(e.state==='idle')e.state='chase';
  impact(G,e.x,e.y,e.z,c);G.fx.text(e.x,e.y+2,e.z,'−'+dmg,'#fff5a3');
  if(e.hp<=0)G._defeatEnemy(e);
 }
 if(active(G)){
  const peer=[...G.remotes.entries()].filter(([id,o])=>eligible(G,id)&&valid(o)).sort((a,b)=>dist(p,a[1])-dist(p,b[1]))[0];
  if(peer){
   const [id]=peer,seq=++r.seq;
   r.pending.set(id,{seq,t,b:r.players.get(id).b});
   net.send('tide',{k:'hit',to:id,i,seq,fruit:d.fruit,blade:d.blade});
   r.locked=t+8;
  }
 }
 if(i===1&&d.fruit===2&&count){S.hp=Math.min(S.maxHp(),S.hp+12);emit('hp');}
 return true;
}
function distanceOK(a,b,max){return dist(a,b)<=max&&Math.abs(a.y-b.y)<4;}
export function tideNet(G,e){
 const r=G.tide,id=e.f,other=G.remotes.get(id),t=G.time;
 if(!r||!other||id===net.id)return;
 if(e.k==='state'){
  r.players.set(id,{on:e.on===true,b:clamp(e.b,CAP),t});return;
 }
 if(e.to!==net.id||!Number.isSafeInteger(e.seq))return;
 if(e.k==='ko'){
  const hit=r.pending.get(id);
  if(!hit||hit.seq!==e.seq||t-hit.t>3||!r.hunt||S.sandbox)return;
  r.pending.delete(id);
  if((r.claims.get(id)||0)>t){S.toast('Rival já caçado · aguarde 2 min');return;}
  r.claims.set(id,t+120);
  const old=r.d.bounty;
  r.d.bounty=Math.min(CAP,old+Math.min(250000,25000+Math.floor(hit.b*.01)));
  S.touch();S.toast('Caçada vencida · +'+money(r.d.bounty-old)+' B');play('win',.7);return;
 }
 const P=G.player,i=e.i;
 if(e.k!=='hit'||!eligible(G,id)||![0,1,3].includes(i)||!Number.isInteger(e.fruit)||!islands[e.fruit]||
   !Number.isInteger(e.blade)||!blades[e.blade]||!distanceOK(P.pos,other,ranges[i]+1.3))return;
 const key=id+'/'+i,prev=r.last.get(key);
 if(prev&&(prev.seq===e.seq||t-prev.t<cooldown[i]*.8))return;
 r.last.set(key,{seq:e.seq,t});r.locked=t+8;
 if(P.iframes>0)return;
 const dmg=Math.ceil(damage(i,e.fruit,e.blade)*(P.block?.35:1));
 S.hp=Math.max(0,S.hp-dmg);G.lastHurt=t;emit('hp');emit('hurt',!!P.block);
 P.pulse(.6,90);play(P.block?'block':'punch_heavy',.62);
 impact(G,P.pos.x,P.pos.y,P.pos.z,i===1?islands[e.fruit][3]:blades[e.blade][2]);
 if(!S.hp){
  net.send('tide',{k:'ko',to:id,seq:e.seq});
  if(!S.sandbox){r.d.bounty-=Math.min(75000,Math.floor(r.d.bounty*.015));S.touch();}
  r.hunt=false;announce(G);G._knockedOut(other.meta.name);
 }
}
function tick(dt,G){
 const r=G.tide,d=r.d,p=G.player.pos,t=G.time;
 if(r.sent!==active(G)||(r.broadcast-=dt)<=0)announce(G);
 if(r.hunt)G.player.stamina=100;
 for(const [id,hit] of r.pending)if(t-hit.t>3)r.pending.delete(id);
 for(const [id,a] of r.players)if(t-a.t>6)r.players.delete(id);
 r.orbs.forEach((o,i)=>{
  o.visible=!owned(d,i);if(!o.visible)return;
  const [,x,z]=islands[i];
  o.position.set(x*37/52,G.world.heightAt(x*37/52,z*37/52)+1.06+.16*Math.sin(t*2),z*37/52);
  o.rotation.y=t*1.7;
  if(dist(p,o.position)<1.7&&Math.abs(o.position.y-p.y)<2.6&&!S.sandbox){
   d.fruits|=1<<i;d.fruit=i;r.mode=1;S.touch();chime(i,.6);
   S.toast('Fruta '+islands[i][5]+' · '+islands[i][6]);impact(G,p.x,p.y,p.z,islands[i][3]);
  }
 });
 const y=G.player.headYaw;
 r.spin=Math.max(0,r.spin-dt);
 const u=r.spin/.39;
 r.blade.visible=r.spin>0?r.cast!==1:r.mode!==1;
 r.blade.material.color.setHex(blades[d.blade][2]);
 r.blade.position.copy(G.player.hands[1].pos);
 r.blade.rotation.set(-.62-u*.74,y,-.31+Math.sin(u*Math.PI*2)*1.12,'YXZ');
 r.arc.visible=u>0;
 if(u){
  r.arc.position.set(p.x-Math.sin(y)*.8,p.y+.98,p.z-Math.cos(y)*.8);
  r.arc.rotation.set(-1.32,y,5*u,'YXZ');r.arc.scale.setScalar((1-u)*(r.cast===3?7:2.4)+.65);r.arc.material.opacity=u*.85;
 }
 const name=[blades[d.blade][0],islands[d.fruit][5],'Dash','Maré'][r.mode],wait=r.cd[r.mode]-t;
 G.modeLabel=(port(p)?'Porto SAFE':r.hunt?'HUNTING':'SAFE')+' · '+money(d.bounty)+' B · '+name+(wait>0?' '+wait.toFixed(1)+'s':' ✓')+(r.comboEnd>t?' ×'+r.combo:'');
}
export function tideMenu(ui,G){
 const r=G.tide;
 if(!r){ui.page='q_root';return;}
 const d=r.d;
 ui.qhead('Maré');
 const text=(y,s)=>ui.text(384,y,s,{a:'center',max:309,fs:14,c:'#fff5cd'});
 const btn=(x,y,w,s,cb,sel=false,off=false)=>ui.btn(x,y,w,36,s,cb,{fs:14,bg:'#235477',sel,off});
 btn(224,60,318,r.hunt?'Hunting ativo · Voltar ao Safe':'Safe ativo · Ativar Hunting',()=>{
  if(r.hunt&&r.locked>G.time){ui.msg='Aguarde '+Math.ceil(r.locked-G.time)+' s após o combate';return;}
  r.hunt=!r.hunt;announce(G);ui.msg=r.hunt?'PvP fora do porto · energia infinita':'PvP desligado';
 },r.hunt);
 text(114,'Bounty '+money(d.bounty)+' · '+d.kills+' abates');
 text(138,'Contrato '+d.kills%5+'/5 · 75 moedas + 60 XP');
 btn(224,155,318,'⚔ '+blades[d.blade][0]+' · Trocar',()=>{
  const next=(d.blade+1)%4;
  if(blades[next][1]>d.kills)ui.msg='Próxima espada com '+blades[next][1]+' abates';
  d.blade=blades[next][1]<=d.kills?next:0;r.mode=0;S.touch();
 });
 islands.forEach((a,i)=>btn(224+i%2*162,198+Math.floor(i/2)*40,156,(owned(d,i)?'◆ ':'🔒 ')+a[5],()=>{
  if(!owned(d,i)){ui.msg='Procure em '+a[0];return;}
  d.fruit=i;r.mode=1;S.touch();ui.msg=a[6];
 },owned(d,i)&&d.fruit===i));
 text(294,'Escolha ataque · Defesa + ação = dash');
 ['I · Espada','O · Fruta','K · Dash','L · Maré'].forEach((name,i)=>btn(224+i%2*162,310+Math.floor(i/2)*40,156,name,()=>{
  r.mode=i;ui.hide();
 },r.mode===i,i===1&&!d.fruits||i===3&&d.kills<5));
 text(405,d.kills<5?'Maré libera com 5 abates':'Maré · golpe em área');
 const rivals=[...r.players].filter(([id,a])=>a.on&&G.time-a.t<3&&G.remotes.has(id)).sort((a,b)=>b[1].b-a[1].b);
 const top=rivals[0];
 text(434,top?'Alvo · '+G.remotes.get(top[0]).meta.name+' · '+money(top[1].b)+' B':'Nenhum caçador à vista');
 text(457,'Safe permite PvE · Hunting ativa PvP');
}
MAPS.tide={name:'Maré',size:168,surface:'sand',swim:true,sky:[0x53d8fa,0xffae7c,0x201640],fog:1.1,spawn:[0,0,0],build,after,tick,
 press:G=>tideCast(G,G.player.blockInput?2:G.tide.mode),
 leave(G){if(G.tide){G.tide.hunt=false;announce(G);G.tide=null;}}
};
MAP_ORDER.push('tide');PORTAL_COLORS.tide=0x27ecd5;MAP_ICONS.tide='⚔';
