import {admin,shows} from './admin.js';
import {net} from './net.js';

const gifts=[
  ['Boas-vindas',150,'stone',10,'150 moedas + 10 pedras'],
  ['Mineração',75,'iron',5,'75 moedas + 5 ferros'],
  ['Exploração',100,'quartz',2,'100 moedas + 2 cristais'],
  ['Prêmio',250,null,0,'250 moedas']
];
const tips=[
  ['Primeiros passos','Boas-vindas! Na Vila, entre nos portais para descobrir novos mapas.'],
  ['Montar equipe','Abra Social → Grupo para criar um grupo ou entrar pelo código.'],
  ['Farm de Terror','Acerte o verde 5 vezes por máquina. Depois corra ao elevador em 20 s!'],
  ['Oferecer ajuda','Quer ajuda? Estou neste mapa. Pode me chamar pelo chat!']
];

export function central(ui,G,a,mk){
  if(!admin.is)return;
  const h=a.hub||(a.hub={tab:0,scope:0,dur:60,page:0,query:'',history:[]});
  const text=(x,y,s,max=710,c='#e6e1ff')=>ui.text(x,y,s,{fs:15,max,c});
  const btn=(x,y,w,s,fn,sel=false,off=false,bg='#393967')=>ui.btn(x,y,w,37,s,fn,{sel,off,bg,fs:15});
  const players=[...G.remotes.values()].filter(r=>r.meta&&r.id).sort((a,b)=>a.meta.level-b.meta.level);
  const selected=players.find(r=>r.id===h.id);
  const name=r=>r.meta.name||'Gato';
  const open=i=>{h.tab=i;h.ask=null;ui.msg='';ui.dirty=true;};
  ['🎉 Admin Abuse','🐾 Acolher','🎁 Apoio','📋 Histórico'].forEach((s,i)=>btn(20+i*183,108,178,s,()=>open(i),h.tab===i));
  function ask(label,who,kind,target,data,duration=0){
    if(h.busy)return;
    h.ask={label,who,kind,target,data,duration};ui.msg='';
  }
  if(h.ask){
    const q=h.ask;
    text(30,190,q.label,690,'#ffdc86');
    text(30,232,'Destino · '+q.who+(q.duration?'   /   '+q.duration+' s':''));
    text(30,273,q.data.text||'Confira o destino antes de enviar.');
    btn(30,311,335,'Cancelar',()=>open(h.tab));
    btn(381,311,350,'Confirmar envio',async()=>{
      if(h.busy||h.ask!==q)return;
      h.ask=null;
      if(!admin.is||q.target.startsWith('p:')&&!G.remotes.has(q.target.slice(2))||
        q.target.startsWith('map:')&&q.target!=='map:'+(G.def.netKey||G.mapId)){
        ui.msg='Destino indisponível';ui.dirty=true;return;
      }
      h.busy=true;ui.msg='Enviando…';ui.dirty=true;
      try{
        const err=await admin.send(q.kind,q.target,q.data,q.data.fx==="showOff"?300:q.duration);
        ui.msg=err||'Enviado ✓';
        h.history.unshift([new Date().toLocaleTimeString(),q.label,q.who,!!err]);
        h.history.length=Math.min(40,h.history.length);
      }finally{h.busy=false;ui.dirty=true;}
    },false,h.busy,'#24745f');
    return;
  }
  if(h.tab===0){
    const scopes=['Só eu','Este mapa','Global'];
    scopes.forEach((s,i)=>btn(20+i*128,158,122,s,()=>{h.scope=i;},h.scope===i));
    [30,60,120,300].forEach((d,i)=>btn(417+i*84,158,79,d+' s',()=>{h.dur=d;},h.dur===d));
    const target=['p:'+net.id,'map:'+mk,'all'][h.scope];
    const who=['Só eu',G.def.name||mk,'Todos os mapas'][h.scope];
    shows.forEach(([id,title,desc],i)=>{
      const x=20+i%2*366,y=211+Math.floor(i/2)*65;
      btn(x,y,359,title,()=>ask(title,who,'effect',target,{fx:id},h.dur),admin.has(id),false,'#613bad');
      text(x+6,y+51,desc,346);
    });
    btn(20,413,355,'Encerrar combos neste destino',()=>ask('Encerrar combos',who,'effect',target,{fx:'showOff'}),false,false,'#803d61');
    btn(386,413,359,'🎊 Confete e cura',()=>ask('Confete e cura',who,'effect',target,{fx:'welcome'}));
  }else if(h.tab===1){
    const list=players.filter(r=>(!h.newOnly||r.meta.level<=10)&&name(r).toLowerCase().includes(h.query));
    const last=Math.max(0,Math.ceil(list.length/5)-1);
    h.page=Math.min(last,h.page);
    btn(20,157,213,h.newOnly?'Níveis 1–10 ✓':'Filtrar até nível 10',()=>{h.newOnly=!h.newOnly;h.page=0;},h.newOnly);
    btn(241,157,242,h.query?'Busca · '+h.query:'Buscar por nome',()=>ui.keyboard('Nome do jogador',h.query,16,v=>{h.query=v.trim().toLowerCase();h.page=0;},'admin'));
    btn(490,157,100,'Limpar',()=>{h.query='';h.newOnly=false;h.page=0;});
    btn(600,157,69,'◀',()=>h.page--,false,!h.page);
    btn(676,157,69,'▶',()=>h.page++,false,h.page>=last);
    text(23,214,list.length+' neste mapa · Página '+(h.page+1)+' de '+(last+1)+' · Selecione para ajudar');
    list.slice(5*h.page,5*h.page+5).forEach((r,i)=>{
      const y=230+i*44;
      text(28,y+19,name(r),295);
      text(332,y+19,'Nível '+(r.meta.level||1),135,'#ffdc86');
      btn(487,y,257,'Abrir apoio individual',()=>{h.id=r.id;open(2);},r.id===h.id);
    });
  }else if(h.tab===2){
    btn(20,156,235,'← Escolher jogador',()=>open(1));
    if(!selected){text(272,175,'Escolha alguém que esteja neste mapa.');return;}
    const who=name(selected),target='p:'+selected.id;
    text(272,175,who+' · Nível '+selected.meta.level,465,'#ffdc86');
    gifts.forEach(([title,coins,item,n,desc],i)=>{
      btn(20,207+i*43,363,title+' · '+desc,()=>ask(desc,who,'give',target,{coins,item,n}),false,false,'#345b63');
    });
    tips.forEach(([label,message],i)=>btn(392,207+i*43,353,'💬 '+label,()=>ask(label,who,'msg',target,{text:message})));
    btn(20,384,231,'❤ Cura e confete',()=>ask('Cura e confete',who,'effect',target,{fx:'welcome'}));
    btn(262,384,230,'✨ Destaque 60 s',()=>ask('Brilho dourado',who,'effect',target,{fx:'gold'},60));
    btn(503,384,242,'Mensagem individual',()=>ui.keyboard('Mensagem para '+who,'',80,v=>{if(v.trim())ask('Mensagem',who,'msg',target,{text:v.trim()});},'admin'));
    text(20,443,'Os kits vão para a bolsa. A cura recupera HP, sem repor vidas do Farm.');
  }else{
    text(20,172,'Envios da Central nesta sessão · '+h.history.length+' de 40 registros',710,'#ffdc86');
    const first=ui.pager(h.history.length,6,433);
    h.history.slice(first,first+6).forEach(([time,label,who,error],i)=>{
      text(20,208+i*35,time+'  '+(error?'Falhou':'Enviado')+' · '+label+' → '+who,720,error?'#ffabab':'#a3f5db');
    });
  }
}
