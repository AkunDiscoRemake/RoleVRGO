import {store} from './util.js';
import {chime,play} from './assets.js';

const games=['Memória','Reflexo','Caça','Banda'];
const tips=['Repita a sequência de sons e símbolos.','Espere a estrela e toque nela.','Pegue a pata acesa por 20 segundos.','Toque os quatro instrumentos livremente.'];
const keys=['★','◆','♥','●'],colors=['#b86a1a','#217eb4','#bd396a','#497c56'];
const random=()=>Math.floor(Math.random()*4);
const scoreKey=id=>'welli-arcade-'+id;
function finish(a,label){
 a.phase='end';a.lit=-1;a.label=label;
 if(a.score>0&&(a.best===0||(a.id===1?a.score<a.best:a.score>a.best))){
  a.best=a.score;store.set(scoreKey(a.id),a.best);a.label+=' · Recorde!';play('win',.45);
 }else play('msg',.35);
}
function choose(a,id){
 Object.assign(a,{id,phase:'ready',label:tips[id],score:0,best:store.get(scoreKey(id),0),lit:-1,seq:[],at:0});
}
function replay(a,t){
 a.phase='demo';a.at=0;a.lit=-1;a.next=t+.48;a.label='Observe…';
}
function start(a,t){
 choose(a,a.id);
 if(!a.id){a.seq=[random(),random()];replay(a,t);}
 if(a.id===1){a.phase='wait';a.next=t+1+Math.random()*3;a.label='Aguarde…';}
 if(a.id===2){a.phase='hunt';a.lit=random();a.next=t+20;a.label='20 s · Acerte a pata';}
 if(a.id===3){a.phase='music';a.label='Improviso · 0 notas';}
}
export function arcadeTick(ui,t=performance.now()/1000){
 const a=ui.arcade;if(!a)return;
 const prev=a.label,lit=a.lit;
 if(a.phase==='demo'&&t>=a.next){
  if(a.lit>=0){a.lit=-1;a.next=t+.15;}
  else if(a.at===a.seq.length){a.phase='repeat';a.at=0;a.label='Sua vez · 0/'+a.seq.length;}
  else{a.lit=a.seq[a.at++];chime(a.lit,.3);a.next=t+Math.max(.25,.55-a.score*.022);}
 }else if(a.phase==='wait'&&t>=a.next){
  a.phase='go';a.start=t;a.lit=0;a.label='★ AGORA!';
 }else if(a.phase==='hunt'){
  if(t>=a.next)finish(a,'Tempo esgotado');
  else a.label=Math.ceil(a.next-t)+' s · Acerte a pata';
 }
 if(a.label!==prev||lit!==a.lit)ui.dirty=true;
}
function press(a,i,t){
 if(a.phase==='repeat'){
  if(i!==a.seq[a.at]){finish(a,'Sequência encerrada');return;}
  chime(i,.3);a.at++;a.label='Sua vez · '+a.at+'/'+a.seq.length;
  if(a.at===a.seq.length){a.score++;a.seq.push(random());replay(a,t);}
 }else if(a.phase==='wait')finish(a,'Cedo demais!');
 else if(a.phase==='go'&&i===0){a.score=Math.max(1,Math.round((t-a.start)*1000));finish(a,'Reflexo');}
 else if(a.phase==='hunt'&&t<a.next){
  if(i===a.lit){a.score++;chime(i,.25);a.lit=(i+1+Math.floor(Math.random()*3))%4;}
  else{a.score=Math.max(0,a.score-1);play('thud',.28);}
 }else if(a.phase==='music'){chime(i,.45);a.lit=i;a.label='Improviso · '+(++a.score)+' notas';}
}
export function arcade(ui,G){
 const a=ui.arcade||(ui.arcade={});
 if(a.id==null)choose(a,0);
 const text=(y,s,c='#ffffff')=>ui.text(384,y,s,{a:'center',fs:16,max:311,c});
 const button=(x,y,w,h,label,cb,bg='#484181',sel=false)=>ui.btn(x,y,w,h,label,()=>{cb();ui.dirty=true;},{fs:16,bg,sel});
 ui.qhead('🎮 Fliperama');
 games.forEach((name,i)=>button(224+i%2*162,62+Math.floor(i/2)*42,156,38,name,()=>choose(a,i),undefined,a.id===i));
 text(164,a.label,'#ffdf88');
 keys.forEach((key,i)=>button(224+i%2*162,185+Math.floor(i/2)*62,156,56,a.lit===i&&a.id===2?'🐾':key,()=>press(a,i,performance.now()/1000),colors[i],a.lit===i));
 const unit=a.id===1?' ms':'';
 text(329,a.id===3?'Toque para criar sua melodia':'Placar '+a.score+unit+'  ·  Recorde '+a.best+unit);
 button(224,352,318,42,a.phase==='ready'?'Jogar':'Recomeçar',()=>start(a,performance.now()/1000),'#297866');
 button(224,403,155,42,'🎲 Emote',()=>{G.emote([1,2,5,6,7,8,9,10,11,12,13,14,15][Math.floor(Math.random()*13)]);ui.hide();});
 button(386,403,156,42,'😺 Emotes',()=>{ui.page='q_emotes';ui.arcade=null;});
}

const moves=[13,14,15,2,8,10,12,6];
const trails=[['Sem rastro'],['Aurora',0x66ffcd,0xb39aff],['Fogo',0xff5728,0xffce53],['Gelo',0x98eaff,0xffffff],['Algodão',0xff99cc,0x93c3ff],['Carmim',0xff1144,0xaa41f4]];
let trail=store.get('trail',0),routine=store.get('routine',[13,14,15]);
if(!Array.isArray(routine)||routine.length!==3||!routine.every(id=>moves.includes(id)))routine=[13,14,15];
if(!Number.isInteger(trail)||!trails[trail])trail=0;
export function danceMenu(ui,G,emotes,potato){
 ui.qhead('🎶 Dança');
 const title=(y,s)=>ui.text(384,y,s,{a:'center',fs:15,c:'#ffe797',max:308});
 title(76,'Toque em cada passo para trocar');
 routine.forEach((id,i)=>ui.btn(224,95+i*40,318,36,(i+1)+'  ·  '+emotes.find(e=>e.id===id).name,()=>{
   routine[i]=moves[(moves.indexOf(id)+1)%moves.length];store.set('routine',routine);
 },{fs:16,bg:'#51408a'}));
 ui.btn(224,221,156,39,'▶ Dançar',()=>{
   G.emote(routine[0]);G.choreo=routine.slice(1);ui.hide();
 },{bg:'#27786e',fs:16});
 ui.btn(386,221,156,39,'🎲 Misturar',()=>{
   routine=routine.map(()=>moves[Math.floor(Math.random()*moves.length)]);store.set('routine',routine);
 },{fs:16});
 title(284,potato?'Rastros pausados no Modo Batata':'Rastro local ao correr');
 trails.forEach(([name],i)=>ui.btn(224+i%2*162,303+Math.floor(i/2)*41,156,37,name,()=>{
   trail=i;store.set('trail',i);
 },{sel:trail===i,fs:16,bg:'#393668'}));
 ui.btn(224,435,318,39,'Voltar aos emotes',()=>{ui.page='q_emotes';},{fs:16});
}
export function funTick(G,dt,perf){
 if(G.choreo?.length&&!G.myEmote){
   const [id,...rest]=G.choreo;G.emote(id);G.choreo=rest;
 }
 if(!trail||perf.profile==='potato'||G.player.speed<1.3)return;
 G.trailTimer=(G.trailTimer||0)-dt;
 if(G.trailTimer>0)return;
 G.trailTimer=.085/Math.max(.3,perf.particles);
 const p=G.player.pos;
 G.fx.burst(p.x,p.y+.09,p.z,trails[trail][1+(Math.floor(G.time*9)%2)],3,.6,-.45);
}
