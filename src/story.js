import {consoleProps,createLights,machineTick,ready,syncStory} from './coop.js';
import {numberedPads} from './festival.js';
import * as T from 'three';
import { S } from './state.js';
import { chime,play } from './assets.js';
import { emit,rng } from './util.js';
import { BOSS_NAMES } from './data.js';

// O texto de cada prova dá contexto às três lembranças do capítulo.
const trials=[
 ['relay','Mimi','Antes dos portais, o sino guiava os gatos de volta à praça. Acenda os três lampiões que ainda respondem ao toque.'],
 ['ghost','Sálvia','As raízes da casa na árvore guardam os caminhos antigos. Um fantasma prendeu o fio de Dona Lã entre elas.'],
 ['order','Safira','As marcas da pirâmide são coordenadas. Refaça a sequência de Safira para alinhar os cacos do mapa.'],
 ['sprint','Seu Bigode','O capitão deixou seis boias no caminho do naufrágio. Acenda todas antes que a maré cubra a passagem.'],
 ['ghost','Floco','O Espectro Ancião congelou a primeira nota. Faça o gelo vibrar nos cristais ou enfrente o guardião com as patas.'],
 ['order','Carteiro','As encomendas de Miaulópolis escondiam a partitura da Vila. Repita a ordem das luzes das janelas.'],
 ['darkknight','Corvina','Os cavaleiros da torre esqueceram quem protegiam. Abra caminho até o retrato sem perder o rastro da sombra.'],
 ['relay','Rei','Rasparam um nome dos livros do castelo. A cozinheira salvou três páginas no fundo dos baús do banquete.'],
 ['sprint','Sol','Os faróis sustentavam a ponte das Ilhas do Céu. Corra pelos sinais para que as nuvens não se dispersem.'],
 ['skeleton','Brasa','A coroa do Rei Esqueleto foi fundida com o metal do sino. Recupere a liga que falta à fornalha.'],
 ['order','Sol','Os faróis do Cânion da Aurora precisam responder na ordem certa. Cada pulso conduz uma nota até a praça.'],
 ['zombie','Mimi','O trem do Festival da Comida trouxe um passageiro sem memória. Afaste os zumbis que seguem o cheiro do banquete.'],
 ['sprint','Carteiro','Quem enviaria uma carta de amanhã? Siga os carimbos antes que a última rota da cidade feche.'],
 ['relay','Eco','As Poolrooms guardam tudo o que a água apaga. Procure as marcas que ficaram na sala sem porta.'],
 ['orc','Pedrita','Os túneis levam à base dos portais. O Chefe Orc tomou os cristais azuis que iluminavam o poço de Pedrita.'],
 ['sprint','Sol','O Autódromo das Patas foi construído sobre o primeiro circuito do sino. Feche a volta para ligar o relógio.'],
 ['order','Mimi','Na Base Lunar, a homenagem a Félicette aponta para seis estrelas. Reproduza o código da carta.'],
 ['vampire','Brasa','O festival devolveu a música à praça. Mas os vampiros ouviram uma segunda melodia sob os seis discos.'],
 ['relay','Aqua','A cúpula do Aero Paraíso filtra as lembranças da chuva. Vista guardou as últimas pérolas nas bolhas.'],
 ['zombie','Eco','Na zona da Infecção Nuclear, uma sirene repete a música ao contrário. O Zumbi Gigante impede que Eco a desligue.'],
 ['order','Sensei','No Campo de Treino, o Sensei reconheceu o ritmo. Era o sinal de retirada dos primeiros guardiões da Vila.'],
 ['darkknight','Garra','A Arena dos Campeões foi o último abrigo dos guardiões. Liberte os lutadores presos no reflexo das muralhas.'],
 ['relay','Dona Lã','O campo de minigolfe reproduz em miniatura as rotas da água. Encontre os três pontos onde os fios se cruzam.'],
 ['sprint','Mestre Ofício','Os artesãos transformaram as rotas em uma pista de luz. Percorra as cores do Grande Prêmio antes que se apaguem.'],
 ['vampire','Corvina','O Conde Miaulácula roubou o reflexo de Sol para manter sua torre acordada. Quebre o encanto do espelho.'],
 ['order','Mestre Ofício','Lenhadores, mineiros e comerciantes ergueram as primeiras casas. Junte os sinais das oficinas para reconstruir a de Sol.'],
 ['orc','Pedrita','Os orcs abriram uma brecha na galeria. Proteja a oficina enquanto Brasa solda os dois lados do sino.'],
 ['relay','Mimi','As trilhas criadas pelos moradores no Studio também chegam à praça. Recolha as luzes dos mundos da comunidade.'],
 ['sprint','Sol','O Gato-Anjo guardou a última melodia no teclado. Leve as notas até a torre antes do último toque.'],
 ['darkknight','Mimi','O Lorde Sombrio apagou os nomes para que ninguém pudesse partir. Quebre o silêncio e devolva a cada gato a escolha de voltar.']
];
export const chapter=i=>trials[i%trials.length];
const center=36;
const slots=Array.from({length:6},(_,i)=>[center+5*Math.sin((i+.5)*Math.PI/3),-5*Math.cos((i+.5)*Math.PI/3)]);
const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
const tint=c=>[(c>>16)/255,(c>>8&255)/255,(c&255)/255];

export function arena(w,r){
  const [kind,guide,context]=chapter(r.level-1);
  Object.assign(r,{kind,guide,context,boss:r.level%5===0,combat:!!BOSS_NAMES[kind]});
  const [,sky,leaf,accent]=w.theme;
  w.heightFn=(x,z)=>Math.abs(x-center)<=10 && Math.abs(z)<=10?0:-12;
  const prop=(shape,x,y,z,s,c,opts)=>w.put('prim/'+shape,x,z,{s,tint:tint(c),abs:y,...opts});
  consoleProps(prop);
  prop('cushion',center,-2.6,0,[20,2.5,20],sky);
  prop('box',center,-.18,0,[20,.18,20],0xf6d6b2);
  prop('hoop',center,.012,0,10,leaf);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=center+9*Math.sin(a),z=9*Math.cos(a);
    prop('cushion',x,0,z,[.64,2.5,.64],i%2?leaf:accent);
    prop('pearl',x,2.5,z,[.85,.85,.85],0xffe7aa);
  }
  for(const [x,z] of slots)prop('cyl',x,0,z,[2,.055,2],sky);
  for(const side of [-1,1])for(const axis of [0,1]){
    const x=center+(axis?9.95*side:0),z=axis?0:9.95*side;
    const size=axis?[.3,1.1,20]:[20,1.1,.3];
    prop('box',x,0,z,size,leaf);w.addBoxC(x,0,z,...size);
  }
}
export function startTrial(G,r){
  r.trial=true;r.step=0;r.timer=0;r.lastPad=-1;r.warning=0;r.cool=2;
  r.phase=1;r.round=0;r.mobs=[];r.random=rng(r.level*3749);
  const order=[0,1,2,3,4,5];
  for(let i=5;i>0;i--){const j=Math.floor(r.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  r.order=order.slice(0,r.kind==='relay'?3:r.kind==='order'?4:6);
  r.preview=r.kind==='order'?6:0;
  r.gate.position.set(center,1.32,-7.25);r.gate.visible=false;
  r.stars.visible=false;
  const add=o=>{G.scene.add(o);G.objs.push(o);return o;};
  r.gems=add(new T.InstancedMesh(new T.OctahedronGeometry(.42),new T.MeshBasicMaterial(),6));
  r.gems.frustumCulled=false;
  if(r.kind==='order')r.numbers=numberedPads(add,slots);
  createLights(r,add);
  if(S.d.echoes?.won||r.teamWon){
    S.d.echoes={level:r.level,mark:3,trial:true,won:true,repairs:r.repairs.slice()};S.touch();
    r.won=true;r.gate.visible=ready(r);r.gate.material.color.setHex(0x52ffb0);
    r.gems.visible=false;if(r.numbers)r.numbers.visible=false;
    respawnTrial(G);return;
  }
  if(r.combat){
    r.round=S.d.echoes?.second && !r.boss ? 1 : 0;
    wave(G,r);
    if(r.boss){
      r.zone=add(new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),
        new T.MeshBasicMaterial({color:0xff305c,transparent:true,opacity:.5,depthWrite:false})));
      // UV radius stays in sync with the actual hit circle as it scales.
      r.charge={value:0};
      r.zone.material.onBeforeCompile=shader=>{
        shader.uniforms.charge=r.charge;
        shader.vertexShader='varying vec2 dangerUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n dangerUV=uv*2.0-1.0;');
        shader.fragmentShader='uniform float charge; varying vec2 dangerUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float radius=length(dangerUV);
          float ring=max(smoothstep(.91,.96,radius),1.-smoothstep(.01,.055,abs(radius-charge)));
          outgoingLight=mix(outgoingLight,vec3(1.,.78,.32),ring);
          diffuseColor.a=mix(diffuseColor.a,.96,ring);
          #include <opaque_fragment>`);
      };
      r.zone.visible=false;
    }
  }
  S.d.echoes={level:r.level,mark:3,trial:true,second:r.round>1};S.touch();
  respawnTrial(G);
  emit('banner',r.guide+' · '+r.page[0],3);
  S.toast(r.combat?'Use as patas ou pise nos cristais dourados.':r.kind==='order'?'Memorize a ordem dos cristais.':'Siga o cristal dourado!','#fff2b0');
}
export function respawnTrial(G){
  G.player.teleport(center,.14,6.8,0);
  G.player.iframes=2;
}
function wave(G,r){
  r.round++;
  const boss=r.boss && r.round===1;
  const count=boss?1:r.level<4?1:2;
  for(let i=0;i<count;i++){
    const e=G.spawnEnemy(r.kind,center+(count===1?0:i?3:-3),-1,boss,boss?4:(r.level+r.round+i+2)%4);
    const hp=boss?5*(90+4*Math.min(42,r.level)):Math.min(75,25+r.level*2);
    e.def={...e.def,hp,dmg:boss?22:6,sp:boss?2.15:1.8};
    e.hp=hp;e.rg=boss?1.45:1;e.story=true;e.state='chase';r.mobs.push(e);
  }
}
function pulse(G,r,p,dt){
  const e=r.mobs[0];
  if(!e.boss||e.state==='dead'){r.zone.visible=false;return;}
  const fury=e.hp<=e.def.hp/2;
  const phase=e.hp<=e.def.hp*.2?3:fury?2:1;
  if(phase!==(r.phase||1)){
    e.def.sp=phase===3?3.25:phase===2?2.75:2.15;
    play('bell',.48,0,.72);G.fx.burst(e.x,e.y+1,e.z,0xff964a,20,3,1);
    emit('banner',phase===3?'Fúria final!':phase===2?'O chefe acelerou!':'Primeira fase',1.3);
  }
  r.phase=phase;
  r.cool-=dt;
  if(r.cool<=0&&!r.zone.visible){
    const type=Math.floor(r.level/5)%3;

    r.zone.position.set(type===1?e.x:p.x,.065,type===1?e.z:p.z);
    r.radius=type===1?4.2:type===2?2.7:2;
    r.zone.visible=true;
    r.charge.value=0;
    r.warning=r.duration=phase===3?.82:fury?.95:1.25;
    chime(0,.25);
    if(e.type==='skeleton')r.radius=3.6;
    if(e.type==='darkknight')r.radius=fury?4.4:3.4;
    if(e.type==='ghost')r.zone.position.set(p.x,.065,p.z);
    r.zone.scale.set(r.radius,1,r.radius);
    return;
  }
  if(!r.zone.visible)return;
  r.warning-=dt;r.charge.value=1-Math.max(0,r.warning/r.duration);r.zone.material.opacity=.44+.16*Math.sin(r.time*14);
  if(r.warning<=0){
    r.zone.visible=false;r.cool=phase===3?.58:fury?.7:1.4;play('thud',.55,0,.68);
    const q=r.zone.position;
    if(e.type==='ghost'){
      e.x=e.hx=2*center-q.x;e.z=e.hz=-q.z;
    }
    G.fx.burst(q.x,.35,q.z,0xff4078,16,3,1);
    if(distance(p,q.x,q.z)<r.radius && p.y<.65 && G.player.iframes<=0){
      if(e.type==='vampire')e.hp=Math.min(e.def.hp,e.hp+12);
      if(e.type==='orc'){G.player.vel.y=3;G.player.vel.z+=3;}
      if(e.type==='zombie')G.player.stamina=Math.max(0,G.player.stamina-20);
      S.hp=Math.max(0,S.hp-24);G.lastHurt=G.time;emit('hp');emit('hurt',false);
      G.player.pulse(.4,80);if(!S.hp)G._knockedOut(e.def.n);
    }
  }
}
export function trialTick(G,r,dt,complete){
  const p=G.player.pos;
  if(p.y<-2||Math.abs(p.x-center)>10||Math.abs(p.z)>10){respawnTrial(G);return;}
  if(r.teamWon&&!r.won){
    r.won=true;r.gems.visible=false;r.gate.material.color.setHex(0x52ffb0);
    if(r.zone)r.zone.visible=false;
    if(r.numbers)r.numbers.visible=false;
    for(const m of r.mobs){m.state='dead';m.respawn=Infinity;m.mesh.visible=false;}
    S.d.echoes.won=true;S.touch();
    S.toast('Prova concluída em equipe!');
  }
  if(r.won){
    machineTick(G,r,dt);
    if(!ready(r))return;
    G.modeLabel=r.level%30===0?'Sol voltou! Atravesse o arco.':'Prova vencida · Entre no arco verde';
    if(distance(p,center,-7.25)<1.32&&p.y<2)complete();
    return;
  }
  const target=r.order[r.step%r.order.length];
  if(r.preview>0){
    r.preview=Math.max(0,r.preview-dt);
    G.modeLabel='Memorize · '+r.order.map(i=>i+1).join('   ');
  }else{
    r.timer+=dt;
    const pad=p.y<1.1?slots.findIndex(([x,z])=>distance(p,x,z)<1.1):-1;
    if(pad>=0&&pad!==r.lastPad){
      if(pad===target){
        r.step++;chime(pad,.36);G.fx.burst(p.x,.5,p.z,0xffd96a,12,2,1);
        if(r.combat){
          const e=r.mobs.find(m=>m.state!=='dead');
          if(e){
            if(r.boss){
              r.chain=r.timer<r.chainUntil?Math.min(4,r.chain+1):1;
              r.chainUntil=r.timer+4.5;
              if(r.chain===4){play('power',.36);G.fx.burst(p.x,1,p.z,0x53f8fc,14,3,1);}
            }
            G.storyHit(e,r.boss?28+4*(r.chain-1):28);
          }
        }
      }else if(r.kind==='order'){
        r.step=0;r.preview=6;S.toast('Tente outra vez. Observe a sequência.');
      }
    }
    r.lastPad=pad;
    if(r.kind==='sprint' && r.timer>40){r.step=0;r.timer=0;S.toast('Tempo esgotado. Recomece nos cristais.');}
    if(r.combat){
      if(r.boss)pulse(G,r,p,dt);
      const alive=r.mobs.filter(e=>e.state!=='dead');
      if(!alive.length){
        if(!r.boss && r.round<2){
          S.d.echoes.second=true;S.touch();wave(G,r);
        }else r.won=true;
      }else{
        const e=alive[0];
        G.modeLabel=r.zone?.visible?'Saia do círculo vermelho ou pule!':
          (r.boss?e.def.n+' · F'+(r.phase||1)+' · '+e.hp+'/'+e.def.hp:'Onda '+r.round+'/2 · '+alive.length)+ (r.boss&&r.timer<r.chainUntil?' · Combo '+r.chain+'/4':' · Patas ou cristal');
      }
    }else{
      r.won=r.step===r.order.length;
      G.modeLabel=(r.kind==='order'?'Repita a sequência':r.kind==='relay'?'Acenda os faróis':'Corrida · '+Math.ceil(40-r.timer)+' s')+' · '+r.step+'/'+r.order.length;
    }
  }
  if(r.won){
    r.gate.visible=false;r.gate.material.color.setHex(0x52ffb0);r.gems.visible=false;
    if(r.zone)r.zone.visible=false;
    if(r.numbers)r.numbers.visible=false;
    S.d.echoes.won=true;S.touch();r.syncIn=0;syncStory(r,0);
    S.toast('Ligue as três máquinas. Acerte a faixa verde duas vezes.');
    const endings=[
      'Floco ouviu a voz de Sol.',
      'Brasa fundiu a coroa no sino.',
      'Pedrita iluminou as galerias.',
      'A voz vinha da Arena.',
      'O espelho se abriu.',
      'Todos os mundos responderam.'
    ];
    if(r.boss)emit('banner',endings[(r.level/5-1)%6],4);
    play('win',.45);G.fx.burst(center,1,-7,0x54ffbf,20,3,1);
    return;
  }
  for(let i=0;i<6;i++){
    const lit=r.kind==='order'?r.preview>0&&r.order[Math.floor((6-r.preview)/1.5)]===i:i===r.order[r.step%r.order.length];
    const [x,z]=slots[i],o=r.pose;
    o.position.set(x,.88+.09*Math.sin(r.time*3+i),z);o.rotation.y=r.time;
    o.scale.setScalar(lit?1.4:.58);o.updateMatrix();r.gems.setMatrixAt(i,o.matrix);
    r.gems.setColorAt(i,r.color.setHex(lit?0xffb100:0x6399de));
  }
  r.gems.instanceMatrix.needsUpdate=r.gems.instanceColor.needsUpdate=true;
}
