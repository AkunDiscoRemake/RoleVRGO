import { S } from './state.js';
import { dayKey,emit } from './util.js';
import { play } from './assets.js';

export const trails = [
  ['Original',null],['Aurora',0x44ffca],['Pôr do sol',0xff8050],
  ['Nebulosa',0xe67bff],['Ouro solar',0xffdf54],['Arco-íris','rainbow']
];
export const ranks=[0,150,500,1200,2500,5000];
export const goals=[
  ['Passeio','meters',500,65,45],
  ['Explorador','worlds',3,90,75],
  ['Constelação','stars',12,120,95]
];
export function passport(){
  const book=S.d.rider ||= {distance:{},trail:0};
  const day=dayKey();
  if(book.daily?.day!==day)book.daily={day,meters:0,worlds:0,stars:0,maps:{},paid:[]};
  return book;
}
export function rank(id){
  const meters=passport().distance[id]||0;
  return ranks.filter(n=>meters>=n).length-1;
}
export function claim(i){
  const d=passport().daily, [,key,target,coins,xp]=goals[i];
  if(S.sandbox||d[key]<target||d.paid.includes(key))return;
  d.paid.push(key);S.addCoins(coins);S.addXp(xp);S.touch();play('quest',.65);
  S.toast('+'+coins+' moedas · +'+xp+' XP');emit('saveNow');
}
export function cycleTrail(id){
  const b=passport();b.trail=(b.trail+1)%(rank(id)+1);
  S.touch();play('sel',.55);
}
export function travel(G,m,dt,last){
  const p=G.player.pos;
  const continuity=m && last.id===m.id && last.map===G.mapId;
  const step=continuity?Math.hypot(p.x-last.x,p.z-last.z):0;
  last.id=m?.id;last.map=G.mapId;last.x=p.x;last.z=p.z;
  if(!step||S.sandbox||step>Math.min(5,dt*48+.05)||G.player.speed<.15)return;
  const b=passport(),d=b.daily,old=b.distance[m.id]||0;
  b.distance[m.id]=old+step;
  d.meters+=step;
  const here=d.maps[G.mapId]||0;
  d.maps[G.mapId]=here+step;
  if(here<25&&here+step>=25)d.worlds++;
  if(Math.floor(old/10)!==Math.floor((old+step)/10))S.touch();
  const tier=ranks.findIndex(n=>old<n&&old+step>=n);
  if(tier>0){
    S.touch();play('levelup',.5);
    S.toast(m.n+' · Novo rastro: '+trails[tier][0]);
    G.fx.burst(p.x,p.y+.6,p.z,0xffdf54,16,2,1);
  }
}
