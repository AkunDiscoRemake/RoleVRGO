import { initSync,syncStory,pressMachine } from './coop.js';
import {arena,startTrial,trialTick} from './story.js';
import * as THREE from 'three';
import { MAPS, MAP_ORDER, MAP_ICONS, PORTAL_COLORS } from './maps.js';
import { themes } from './palette.js';
import { rng, hashStr, emit } from './util.js';
import { chime, play } from './assets.js';
import { S } from './state.js';

// Cada lembrança é uma página. O percurso muda mesmo após o último capítulo.
export const book = [
  ['O sino mudo','village','Mimi acordou antes do sol.','O sino da Vila não tocou.','Dentro dele havia uma pegada.'],
  ['A linha de ouro','forest','Dona Lã reconheceu o desenho.','Era o ponto que unia os mundos.','Um fio levava até a floresta.'],
  ['O mapa de vidro','desert','A areia guardava cacos de vidro.','Brasa juntou os cacos no calor.','Um mapa surgiu contra a luz.'],
  ['O porto suspenso','island','Seu Bigode leu o mapa ao avesso.','O mar de cima também tem maré.','Um barco subiu com a espuma.'],
  ['A voz no gelo','snow','Floco ouviu um miado no gelo.','Não era um pedido de ajuda.','Era a primeira nota do sino.'],
  ['A cidade sem som','neon','A cidade piscava em silêncio.','Mimi contou os clarões nas ruas.','Cada janela cantava uma nota.'],
  ['A sombra','dark','Uma sombra recolhia as notas.','Era o eco de um gato esquecido.','Ele só queria ouvir seu nome.'],
  ['O retrato','castle','No castelo havia um retrato.','Atrás dele, três letras a lápis.','Mimi chamou bem baixinho: Sol.'],
  ['A travessia','sky','Sol abriu uma ponte de nuvens.','Eu acendia os faróis, ele disse.','Até o último caminho se apagar.'],
  ['A última brasa','volcano','Brasa abriu a velha fornalha.','Sol soprou sobre uma centelha.','O fogo tomou a forma de um sino.'],
  ['Os faróis','aurora','A Aurora cruzou o cânion.','Um farol respondeu ao outro.','O som encontrou a Vila.'],
  ['O primeiro toque','food','A festa começou com um toque.','Sol gravou seu nome no sino.','Outro fio brilhou sob a mesa…'],
  ['Carta do futuro','city','O fio saía de um envelope.','O selo tinha a data de amanhã.','Dentro, um convite para Mimi.'],
  ['A tinta invisível','pool','A carta parecia em branco.','Na água, surgiram seis círculos.','Sol viu a planta da praça.'],
  ['Pedra que canta','mine','Sob a praça havia uma galeria.','Brasa encostou na primeira pedra.','O som fez as outras brilharem.'],
  ['A volta de Sol','track','Sol correu de pedra em pedra.','Mimi marcou o tempo na areia.','O último passo abriu uma porta.'],
  ['O relógio da Lua','moon','Do outro lado, a Lua girava.','Uma volta fez o dia recomeçar.','Mimi escreveu o convite de ontem.'],
  ['Seis luzes','village','Os seis discos tomaram a praça.','Sol tocou. A Vila inteira dançou.','Nascia o Festival dos Bigodes.'],
  ['A chuva ao contrário','aero','Aqua viu a chuva subir do lago.','Uma pérola continha outra Vila.','Nela, Sol ainda estava sozinho.'],
  ['A sirene','nuke','A sirene copiava a voz de Sol.','O alarme espalhava a infecção.','Eco ouviu um pedido de socorro.'],
  ['O sinal de retirada','training','O Sensei abriu o velho caderno.','A última lição estava rasgada.','Uma garra marcava a página.'],
  ['O juramento','arena','Garra guardou a folha por anos.','Prometemos fechar os portais.','Algo nos seguia pelos espelhos.'],
  ['O leito do rio','golf','Dona Lã mostrou o rio enterrado.','Cada curva era um portal antigo.','O último levava à largada.'],
  ['As sete faixas','gp','As pistas eram fios de luz.','Um deles não tinha reflexo.','Sol seguiu a faixa sem cor.'],
  ['O espelho do Conde','dark','Corvina abriu a torre proibida.','O Conde guardava nomes em vidro.','Um deles era o de Sol.'],
  ['Uma casa para Sol','village','As oficinas doaram madeira.','Mimi pregou um nome na porta.','O reflexo achou o caminho de casa.'],
  ['Duas metades','mine','Brasa reconheceu a rachadura.','O sino partiu ao fechar a torre.','Uma metade chamava. A outra ouvia.'],
  ['Mundos de papel','sky','Os gatos desenharam novos mapas.','O Studio deu forma aos desenhos.','Cada mundo ganhou seu próprio fio.'],
  ['A tecla em silêncio','moon','No nível cem, asas se abriram.','O Gato-Anjo tocou o teclado.','A tecla muda tinha o som de Sol.'],
  ['O último nome','castle','O Lorde temia perder seu povo.','Prendeu os nomes e calou o sino.','Sol escolheu abrir os caminhos.']
];
const tint = n => [(n>>16)/255,(n>>8&255)/255,(n&255)/255];

export function route(level){
  const random=rng(hashStr('ecos/'+level)), page=book[(level-1)%book.length];
  const difficulty=Math.min(1,(level-1)/16), count=6+Math.floor(random()*3)+Math.floor(difficulty*3);
  const islands=[{x:0,y:0,z:27,width:8,depth:7}];
  let memory=0;
  for(let i=1;i<=count;i++){
    const prev=islands[i-1],end=i===count;
    const width=end?6:4.7-difficulty*1.25+random()*.55, depth=end?5:3.2+random();
    const x=Math.max(-7,Math.min(7,prev.x+(random()-.5)*(3.6+difficulty*1.3)));
    const z=prev.z-(depth+prev.depth)/2-.48-random()*(.42+difficulty*.48);
    const y=prev.y+(random() > .43 ? .42 : -.26);
    const mark=memory<3 && i===Math.floor((memory+1)*count/4);
    islands.push({x,y,z,width,depth,mark:mark?++memory:0});
  }
  return {level,page,islands};
}

function build(w,E){
  const saved=S.d.echoes||{};
  const level=Number.isSafeInteger(saved.level)&&saved.level>0?saved.level:1;
  const run=w.echoes=route(level), [,biome]=run.page;
  this.netKey='echoes_'+level;
  this.skyT=['dark','neon','aurora'].includes(biome)?790:270;
  const palette=w.theme=biome==='village'?[0xffdedb,0xf599d7,0xff6999,0xffd963,0x8e65d7]:themes[biome], [,sky,leaf,accent,water]=palette;
  this.sky=[palette[0],accent,sky];
  this.noClouds=biome==='dark'||biome==='neon';
  const random=rng(hashStr('garden/'+level));
  arena(w,run);
  const put=(shape,x,y,z,s,c,extra)=>w.put('prim/'+shape,x,z,{abs:y,s,tint:tint(c),...extra});
  E.portal('village',-2.55,28.7);
  E.portals[0].floor=0;
  // Nuvens em camadas e arcos altos emolduram a rota sem ocupar a linha de salto.
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=side*(9+random()*8), z=20-i*10, y=6+random()*5;
    if(['desert','castle','volcano'].includes(biome)){
      for(const u of [-1,1]){
        put('cyl',x+u*2,-4,z,[1.25,y+4,1.25],accent);
        put('cushion',x+u*2,y-.6,z,[1.8,.6,1.8],leaf);
      }
      put('cushion',x,y,z,[6.5,.65,1.85],accent);
    } else if(this.noClouds){
      for(let k=0;k<4;k++){
        const h=1+random()*6;
        put('cushion',x+k*side,y-h,z,[.16,h,.16],k%2?accent:water);
        E.lamp(x+k*side,y-h,z,accent);
      }
    } else {
      put('cushion',x,y,z,[7,.75,2.4],0xffd0e1);
      for(let j=-1;j<=1;j++)put('pearl',x+j*1.95,y+.18,z,[3.2,j?1.65:2.85,2.5],0xfff2eb);
    }
  }
  for(const [i,p] of run.islands.entries()){
    const {x,y,z,width,depth}=p;
    w.addBoxC(x,y-1.95,z,width,1.95,depth);
    put('cushion',x,y-1.95,z,[width-.16,1.82,depth-.16],i%2?sky:water);
    put('cushion',x,y-.47,z,[width,.48,depth],i%2?leaf:accent);
    put('cushion',x,y-.19,z,[width+.03,.19,depth+.03],0xfff0c8);
    for(let j=-1;j<2;j++)put('pearl',x+j*width*.23,y-1.23,z+depth*.5-.08,[.4,.4,.15],accent);
    if(p.mark)put('hoop',x,y+.04,z,1.85,0xffbe44);
    if(i>0 && !p.mark && i<run.islands.length-1){
      const side=random()<.5?-1:1;
      w.put('nature/flower_redA',x+side*(width/2-.42),z,{abs:y,s:2.7,detail:true});
    }
    for(const side of [-1,1]){
      const px=side*(12+random()*9), base=-5-random()*5, top=-2+random()*5;
      put('cushion',px,base,z,[6,top-base,5],water);
      put('cushion',px,top,z,[6.1,.45,5.1],leaf);
      w.put(biome==='snow'?'nature/tree_pineRoundC':biome==='island'?'nature/tree_palmTall':'nature/tree_oak',px,z,{abs:top+.35,s:4+random()*5});
      put('cyl',px-1.8,top,z,[.075,6,.075],accent);
      E.lamp(px-1.8,top+6,z,0xffe386);
      if(i%2===0)for(let j=-1;j<=1;j++)
        put('pearl',px+j*2,-6+random()*.42,z,[5,2.6,4],0xffd7e6);
    }
  }
  const end=run.islands[run.islands.length-1];
  E.sign(run.boss?'Chefe do capítulo':'Prova do capítulo',end.x,end.y+3.5,end.z);
  for(const side of [-1,1]){
    put('cushion',end.x+side*1.56,end.y,end.z,[.56,2.84,.58],accent);
    put('cone',end.x+side*1.56,end.y+2.82,end.z,[.92,1,.92],leaf);
  }
  put('cushion',end.x,end.y+2.6,end.z,[3.7,.43,.65],accent);
}

function after(G,add){
  const r=G.world.echoes;
  initSync(r);
  G.sky.theme=G.world.theme;
  r.marks=r.islands.filter(p=>p.mark);
  r.next=Math.min(3,Math.max(0,S.d.echoes?.mark|0));
  r.time=0;
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5, radius=i%2?.24:.45;
    shape[i?'lineTo':'moveTo'](Math.sin(a)*radius,Math.cos(a)*radius);
  }
  shape.closePath();
  r.stars=add(new THREE.InstancedMesh(new THREE.ExtrudeGeometry(shape,{depth:.09,bevelSegments:1,bevelSize:.045,bevelThickness:.04}),new THREE.MeshBasicMaterial(),3));
  r.stars.frustumCulled=false;
  r.pose=new THREE.Object3D();
  r.color=new THREE.Color();
  const last=r.islands[r.islands.length-1];
  r.gate=add(new THREE.Mesh(new THREE.TorusGeometry(1.13,.1,6,32),new THREE.MeshBasicMaterial({color:0xc480b7})));
  r.gate.position.set(last.x,last.y+1.3,last.z);
  if(S.d.echoes?.trial && r.next===3)startTrial(G,r);
  else if(r.next) restore(G,r);
  r.message=4;
  r.lines=[];
  for(const word of (r.guide+' · '+r.context).split(' ')){
    const i=r.lines.length-1;
    if(i<0||r.lines[i].length+word.length>38)r.lines.push(word);
    else r.lines[i]+=' '+word;
  }
}

function restore(G,r){
  const p=r.next?r.marks[r.next-1]:r.islands[0];
  G.player.teleport(p.x,p.y+.12,p.z,0);
}

function tick(dt,G){
  const r=G.world.echoes, p=G.player.pos;
  if(G.pending)return;
  r.time+=dt;r.message-=dt;syncStory(r,dt);
  if(r.trial){
    trialTick(G,r,dt,()=>{
      const finale=r.level%book.length===0;
      const coins=finale?150:r.boss?45:12,xp=finale?300:r.boss?90:30;
      S.d.echoes={level:r.level+1,mark:0};S.touch();
      S.stat('echoTrial');if(r.boss)S.stat('echoBoss');if(finale)S.stat('echoFinal');
      S.addXp(xp);S.addCoins(coins);
      emit('banner',(finale?'Fim do ciclo':r.boss?'Chefe vencido':'Prova concluída')+' · +'+xp+' XP · +'+coins+' moedas',3);
      if(finale)S.toast('O sino voltou a tocar. Agora cada mundo pode responder.','#ffdf93');
      play('win',.55);G.pending='echoes';G.fade=.001;
    });
    return;
  }
  // Orientação inicial fora da área de salto, inclusive no visor VR.
  if(p.y< -5){restore(G,r);play('pickup',.23);return;}
  const near=q=>Math.hypot(p.x-q.x,p.z-q.z)<1.24 && p.y>=q.y-.18 && p.y<q.y+1.85;
  if(r.next<3 && near(r.marks[r.next])){
    const point=r.marks[r.next++];
    S.d.echoes={level:r.level,mark:r.next}; S.touch();
    chime(r.next+1,.48);G.fx.burst(point.x,point.y+1,point.z,0xffdb74,14,2,1);
    G.player.pulse(.17,50);r.message=4.5;
  }
  for(let i=0;i<3;i++){
    const q=r.marks[i],o=r.pose;
    o.position.set(q.x,q.y+1+.15*Math.sin(r.time*2+i),q.z);
    o.rotation.y=.55*Math.sin(r.time*2);
    o.scale.setScalar(i<r.next?0:i===r.next?1:.67);
    o.updateMatrix();r.stars.setMatrixAt(i,o.matrix);
    r.stars.setColorAt(i,r.color.setHex(i===r.next?0xffbb22:0x86eaff));
  }
  r.stars.instanceMatrix.needsUpdate=true;r.stars.instanceColor.needsUpdate=true;
  if(r.next===3){
    r.gate.material.color.setHex(0x6fffd9);
    if(near(r.islands[r.islands.length-1])){
      startTrial(G,r);return;
    }
  }
  G.modeLabel=!r.next && r.time<r.lines.length*3.2 ? r.lines[Math.floor(r.time/3.2)] :
    r.message>0 ? (r.next?r.page[1+r.next]:'Pule e siga as estrelas douradas') :
    'Fase '+r.level+' · '+r.page[0]+' · '+(r.next===3?'Entre no arco':r.next+'/3 ecos');
}

MAPS.echoes={name:'Trilha dos Ecos',size:104,spawn:[0,27,0],surface:'grass',grav:.82,noWx:true,
  sky:[0xffddad,0xff89bb,0x49258a],build,after,tick,press:pressMachine,amb(){return {wind:.14};}};
MAP_ORDER.push('echoes');
MAP_ICONS.echoes='🌠';
PORTAL_COLORS.echoes=0xffb458;
themes.echoes=themes.village;
