import * as T from 'three'
import {MAP_ORDER,MAPS,MAP_ICONS,PORTAL_COLORS} from './maps.js'
import {S} from './state.js'
import {emit} from './util.js'
import {play} from './assets.js'
import {city,figure} from './yorkArt.js'
import {themes} from './palette.js'

export const missingYork=()=>MAP_ORDER.filter(k=>k!=='yorkilly'&&!S.d.maps.includes(k))
export function lockedYork(id){
 if(id!=='yorkilly')return false
 const left=missingYork()
 if(left.length)S.toast('Yorkilly · Falta visitar '+left.map(k=>MAPS[k].name).slice(0,3).join(', ')+(left.length>3?'…':''))
 return !!left.length
}
const names=['Stevenlly','Vulto','Ferrão','Dummy Violeta','Dummy Âmbar','Dummy Jade']
function summon(G,i,x,z){
 const e=G.spawnEnemy(i?'skeleton':'orc',x,z,!i,figure(i))
 e.def={...e.def,n:names[i],s:i===0?1.5:i===2?1:.78,sp:[1.65,1.4,4.2,2,2.5,3][i],hp:i?35:600,dmg:i?7:16}
 e.hp=e.def.hp;e.ry=0
 if(i)e.state='chase'
 return e
}
const powers=['Badalada','Ponteiro','Fios de ouro']
function tick(dt,G){
 const r=G.world.york,b=r.boss,p=G.player.pos
 if(b.state==='dead'){
  if(!r.won){
   r.won=true;r.mark.visible=false
   for(const e of r.minions){e.state='dead';e.respawn=Infinity;e.mesh.visible=false}
   S.toast('Yorkilly livre! · Arte de Jeny')
  }
  G.modeLabel='Stevenlly derrotado · Portal ao sul';return
 }
 if(!['chase','strike','windup','hurt'].includes(b.state)||G.pending){
  r.mark.visible=false;r.wait=3;G.modeLabel='Yorkilly · Aproxime-se de Stevenlly';return
 }
 G.modeLabel='Stevenlly · '+b.hp+' / 600'+(r.mark.visible?' · '+powers[r.phase]:'')
 r.wait-=dt
 if(r.wait>0)return
 const m=r.mark
 if(!m.visible){
  r.phase=(r.phase+1)%3
  m.visible=true;m.position.set(p.x,.07,p.z)
  m.scale.set(r.phase===1?1.25:3,1,r.phase===1?9:3)
  m.material.color.setHex([0xff3838,0xff8524,0xb145ff][r.phase])
  r.wait=b.hp<300?.95:1.45
  G.fx.text(p.x,2.3,p.z,powers[r.phase]+'!','#fff1af');play('thud',.65)
  return
 }
 m.visible=false;r.wait=b.hp<300?3:5
 const x=m.position.x,z=m.position.z
 G.fx.burst(x,.6,z,m.material.color.getHex(),26,5);play('punch_heavy',.8)
 if(Math.hypot((p.x-x)/m.scale.x,(p.z-z)/m.scale.z)<1&&p.y<1.4&&G.player.iframes<=0){
  const block=!!G.player.block
  S.hp=Math.max(0,S.hp-(block?5:18));G.lastHurt=G.time
  if(r.phase===0)G.player.vel.y=5
  if(r.phase===2){G.player.vel.x=(b.x-p.x)*2;G.player.vel.z=(b.z-p.z)*2}
  emit('hp');emit('hurt',block)
  if(!S.hp)G._knockedOut(names[0])
 }
 for(const i of [[1],[2],[3,4,5]][r.phase]){
  const prev=r.minions.find(e=>e.def.n===names[i])
  if(prev&&prev.state!=='dead')continue
  const sx=b.x+Math.sin(i*2.1)*2,sz=b.z+Math.cos(i*2.1)*2
  if(prev){
   Object.assign(prev,{x:sx,hx:sx,z:sz,hz:sz,state:'chase',hp:prev.def.hp,st:.5,kx:0,kz:0})
  }else r.minions.push(summon(G,i,sx,sz))
 }
}
MAPS.yorkilly={name:'Yorkilly',size:64,spawn:[0,15,0],surface:'stone',sky:[0xffcb85,0xc77466,0x392036],fog:1,
 build(w,E){
  w.buildGround(32,(x,z,h,c)=>{c[0]=119;c[1]=68;c[2]=51})
  w.yorkCity=city(w)
  E.portal('village',5,17)
  E.sign('Yorkilly · Jeny',0,2,18)
 },
 after(G,add){
  add(new T.Mesh(G.world.yorkCity,new T.MeshLambertMaterial({vertexColors:true})))
  const mark=add(new T.Mesh(new T.CircleGeometry(1,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.67,depthWrite:false})))
  mark.visible=false
  G.world.york={boss:summon(G,0,0,0),mark,phase:-1,wait:3,minions:[]}
  S.toast('Yorkilly · Saia das marcas no chão!')
 },tick}
themes.yorkilly=[0xffe4ae,0x794257,0xfaba55,0xc57c47,0xffedab]
MAP_ICONS.yorkilly='🕰';PORTAL_COLORS.yorkilly=0xfaba55;MAP_ORDER.push('yorkilly')
