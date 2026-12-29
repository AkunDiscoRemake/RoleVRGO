import {admin} from './admin.js'
import {net} from './net.js'
import {S} from './state.js'
import {emit} from './util.js'

const flags=[
 ['attack','Atacar monstros'],['boss','Incluir chefes'],['priority','Priorizar chefes'],
 ['heal','Cura abaixo de 50%'],['energy','Recuperar energia'],['dodge','Esquiva automática'],
 ['coins','Atrair moedas'],['items','Atrair itens'],['approach','Aproximar do alvo']
]
let run=null
const options=new Set(['attack','heal','coins','items'])
let range=12
export function stopKaitun(){run=null}
export function kaitunPanel(ui,G){
 if(!admin.is)return
 const btn=(x,y,w,label,action,on)=>ui.btn(x,y,w,44,label,()=>{action();ui.dirty=true},{fs:16,bg:on?'#186b59':'#35304e'})
 ui.text(23,128,'AUTO KAITUN  ·  PvE local  /  '+(run?'Ativo':'Pausado'),{c:'#ffd76a',fs:20})
 flags.forEach(([id,label],i)=>{
  const enabled=options.has(id)
  btn(20+i%3*244,150+Math.floor(i/3)*52,234,(enabled?'✓ ':'○ ')+label,()=>enabled?options.delete(id):options.add(id),enabled)
 })
 btn(20,312,234,'Alcance · '+range+' m',()=>range=range===24?6:range*2)
 btn(264,312,234,'Perfil de farm',()=>{options.clear();for(const k of ['attack','heal','energy','coins','items','approach'])options.add(k)})
 btn(508,312,234,run?'Parar tudo':'Iniciar',()=>{
  if(run)return stopKaitun()
  if(!net.online||!admin.ids.has(net.id))return S.toast('Reconecte para confirmar o admin')
  run={world:G.world,next:0,heal:0}
 },!!run)
 ui.text(22,390,'Para ao trocar de mapa ou cair. Não ataca jogadores nem inimigos de Ecos.',{fs:15})
 ui.text(22,420,'Aproximar do alvo teleporta você. Ative só se quiser esse movimento.',{fs:15})
}
export function kaitunTick(G){
 if(!run)return
 if(!admin.is||!net.online||!admin.ids.has(net.id)||G.world!==run.world||G.pending||S.hp<=0)return stopKaitun()
 const p=G.player,t=G.time
 if(p.frozen||t<run.next)return
 run.next=t+.35
 const use=k=>options.has(k),dist=e=>Math.hypot(e.x-p.pos.x,e.y-p.pos.y,e.z-p.pos.z)
 if(use('heal')&&S.hp<S.maxHp()/2&&t>=run.heal){emit('adminHeal');run.heal=t+4}
 if(use('energy'))p.stamina=100
 for(const d of G.drops)if(use(d.gem?'items':'coins')&&dist(d)<=range){
  d.x=p.pos.x;d.z=p.pos.z;d.y=p.pos.y+.5;d.land=true
 }
 let target,best=Infinity
 for(const e of G.enemies){
  if(e.state==='dead'||e.story||e.pursuer)continue
  const d=dist(e)
  if(use('dodge')&&e.state==='windup'&&d<2.4*e.rg&&p.dodgeCd<=0){p.iframes=.65;p.dodgeCd=1}
  if(!use('attack')||d>range||(e.boss&&!use('boss'))||(!use('approach')&&d>4))continue
  const score=d-(use('priority')&&e.boss?30:0)
  if(score<best){target=e;best=score}
 }
 if(!target)return
 const e=target
 if(dist(e)>4){
  const v=p.pos.clone().set(e.x,e.y+.8,e.z)
  if(!G.world.collide(v,.35,null))p.teleport(e.x,e.y+.15,e.z)
  return
 }
 e.hp-=18;e.flash=.16
 G.fx.burst(e.x,e.y+.7,e.z,0xffbf48,5,2)
 if(e.hp<=0)G._defeatEnemy(e)
}
