import {natal} from './natal.js';
import {crystalSkins} from './crystal.js';
import * as T from 'three';
import { ACHIEVEMENTS } from './data.js';

// Pelagem, detalhes, chapéu, roupa e adereço tridimensional de cada conquista.
const designs = {
  aero30:'a0fff4 00df94 0 0 aeroCat',
  astro:'fff5f3 ff776b 0 0 astronaut',
  echoTrial:'627acf ffe497 0 4 crystal',echoBoss:'21316b 80ffe3 8 0 cape',echoFinal:'ffab46 fff7c8 9 0 wing',
  fest0:'f96f42 ffef74 0 7 bolts', fest1:'594593 ffdd89 1 0 keys',
  fest2:'3f94a9 9bffcc 3 0 crystal', trio:'df549b ffe49a 2 6 wing',
  fl1:'ffad75 fff5ca 0 4 wing', fl2:'514767 cda583 0 2 pack',
  mi1:'98664f ffe296 5 7 ore', mi2:'343859 6df3ef 5 13 crystal',
  ge1:'f6d894 2acfda 0 6 crystal', hi1:'ff8561 ffe99a 0 5 paw',
  ko1:'a03150 ffd875 0 4 belt', ko2:'362163 ffe55e 2 0 cape',
  cb1:'704de0 ff78d7 0 2 bolts', bl1:'668592 9fffff 12 13 shield',
  ch1:'be6b48 ffdd96 7 7 pack', ch2:'431d48 ffd359 1 14 coin',
  se1:'e7af82 a1f6ed 0 9 lens', se2:'48347b d3c1ff 8 8 book',
  vi1:'eb9261 63e2ce 4 4 pack', gf1:'f4ead9 5dde8d 0 5 flag',
  gf2:'387c65 ffe3a1 3 9 ball', mn1:'907cc8 d3eeff 0 8 orbit',
  tr2:'3c6694 ef946d 11 7 chimney', code1:'301e59 50f6db 0 4 pixel',
  fe1:'efe9df 7cace7 0 0 orbit', an1:'fff3d9 ffc753 9 0 keys',
  gp1:'fa525b 6ee5ff 0 7 fins', gp2:'221a43 9675ff 0 12 bolts',
  gp3:'333952 ffcb49 2 7 flag', jb1:'cc8552 fff19c 5 14 pack',
  jb2:'f296af fcc567 1 14 purse', cl1:'f37943 ffe5c4 0 5 pixel',
  tr1:'3062b8 ffad47 0 12 fins', sk1:'b1e3ff ffffff 2 1 wing',
  lava1:'472941 ff623f 12 0 crystal', zz1:'74bf72 ffea55 0 6 coin',
  nk1:'493953 9bf434 0 8 spores', nk2:'f3faf4 42cfb8 0 8 shield',
  fi1:'b48c6d f7e9b8 0 0 fisher', fi2:'2d4775 42f3e4 2 0 fins',
  di1:'dbac6e 81eadc 4 7 lens', lv1:'ffbc80 fef1ce 3 5 paw',
  lv2:'7160be ffd268 0 9 cape', co1:'d89943 ffea71 1 2 purse',
  so1:'ec719d ffd5da 3 6 wing', em1:'966bf4 ffb75c 0 10 pixel',
  qu1:'f2f3fb fc7067 0 8 cross', ev1:'272562 ffd789 8 0 orbit',
  ki1:'698857 f7dc87 0 4 lens', ki2:'353a4b f26780 7 13 cape',
  lu1:'c76842 f0c37a 6 2 log', cr1:'a2704a 8de3ea 0 7 gear',
  sw1:'ff9b51 fff5cb 0 2 fins', po1:'74c4ee f8b2ef 0 6 bubbles',
  bo1:'582c68 f66e64 2 13 shield', ct1:'798bc7 ffe5a8 11 9 book',
  al1:'c17cd8 8dffef 8 6 ore', fr1:'ffe3c8 f982ac 3 1 paw'
};
export const rewards = ACHIEVEMENTS.map(a=>{
  const [fur,detail,hat,outfit,kind]=designs[a.id].split(' ');
  return {id:'award_'+a.id,ach:a.id,n:a.n,fur:'#'+fur,fur2:'#'+detail,hat:+hat,outfit:+outfit,kind};
});
export const virada={id:'virada27',n:'🌟 Virada 2027 · Jeny',kind:'virada',fur:'#454060',fur2:'#ffda09',hat:0,outfit:0};
const byId=new Map([virada,...rewards,...crystalSkins,...natal].map(r=>[r.id,r]));
export const rewardFor=id=>byId.get(id);

// As peças seguem a animação do tronco. Todos os enfeites entram na mesma malha do gato.
export function adorn(b,r,rgb){
  const c=rgb(r.fur2), dark=rgb(r.fur,.58), white=[255,246,223];
  const pearl=(x,y,z,size,col=c)=>b.oval(size,size,size,x,y,z,col,0,[0,0,0],0,7);
  const box=(w,h,d,x,y,z,col=c)=>b.box(w,h,d,x,y,z,col,0);
  const ring=(x,y,z,size,col=c)=>b.add(new T.TorusGeometry(size,.013,5,16).translate(x,y,z),col,0,[0,0,0]);
  const gem=(x,y,z,s,col=c)=>b.add(new T.OctahedronGeometry(s).translate(x,y,z),col,0,[0,0,0]);
  const sides=[-1,1];
  switch(r.kind){
    case 'wing':case 'fins':
      for(const s of sides)for(let i=0;i<3;i++)
        b.oval(.066,.19-i*.027,.043,s*(.255+i*.071),.58-i*.046,.14,i===1?white:c,0,[0,0,0],-s*(.45+i*.25),8);
      break;
    case 'crystal':case 'ore':case 'bolts':
      for(const s of sides)for(let i=0;i<3;i++)
        gem(s*(.22+i*.052),.61+(r.kind==='bolts'?-i:i)*.075,.11,.086-i*.012,i===1?white:c);
      if(r.kind==='ore')box(.43,.24,.14,0,.5,.22,dark);
      break;
    case 'cape':
      for(let i=0;i<5;i++)box(.36+i*.05,.12,.055,0,.68-i*.108,.21+i*.026,i===4?c:dark);
      for(const s of sides)pearl(.2*s,.69,0,.056);
      break;
    case 'pack':case 'book':case 'purse':
      b.rounded(.43,.34,.19,.045,0,.53,.245,dark);
      box(.44,.12,.21,0,.62,.25);pearl(0,.56,.36,.045,white);
      for(const s of sides)box(.04,.35,.41,s*.147,.54,0);
      if(r.kind==='book')box(.06,.35,.21,-.17,.53,.25,white);
      if(r.kind==='purse')ring(0,.52,-.218,.073);
      break;
    case 'shield':case 'belt':
      box(.47,.076,.405,0,.447,0,dark);
      b.oval(.125,r.kind==='shield'?.16:.08,.046,0,.49,-.218,c);
      gem(0,.495,-.267,.055,white);break;
    case 'coin':case 'lens':case 'gear':case 'orbit':
      ring(0,.55,-.222,.092);
      if(r.kind==='coin')b.oval(.083,.083,.025,0,.55,-.222,c);
      if(r.kind==='lens')box(.03,.11,.035,.075,.44,-.22);
      if(r.kind==='gear')for(let i=0;i<8;i++)box(.043,.043,.04,.11*Math.cos(i*.785),.55+.11*Math.sin(i*.785),-.22);
      if(r.kind==='orbit'){ring(0,.65,.22,.47);pearl(.45,.78,.22,.074,white);}
      break;
    case 'paw':
      pearl(0,.5,-.213,.055);
      for(let i=-1;i<=1;i++)pearl(.064*i,.597-.023*Math.abs(i),-.211,.026);
      break;
    case 'flag':
      box(.022,.99,.022,.23,.87,.22,white);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(.08,.08,.025,.28+i*.08,1.32-j*.08,.22,(i+j)%2?dark:c);
      break;
    case 'keys':
      for(let i=0;i<7;i++){box(.065,.15,.05,(i-3)*.07,.48,-.22,white);if(i%3)box(.034,.08,.044,(i-3)*.07-.032,.52,-.25,dark);}
      break;
    case 'pixel':
      for(const s of sides){box(.17,.083,.046,s*.1,.985,-.235,dark);box(.042,.042,.05,s*.082,.99,-.24,c);}
      break;
    case 'log':case 'chimney':
      for(const s of sides)b.cyl(.084,.084,r.kind==='log'?.65:.93,8,s*.155,.69,.26,dark,0);
      box(.48,.08,.24,0,.61,.25);break;
    case 'cross':box(.16,.05,.04,0,.56,-.22);box(.05,.16,.04,0,.56,-.22);break;
    case 'ball':pearl(0,.55,-.21,.084,white);ring(0,.55,-.224,.087);break;
    case 'spores':case 'bubbles':
      for(const s of sides)for(let i=0;i<3;i++){
        const x=s*(.25+.06*(i%2)), y=.44+.145*i;
        if(r.kind==='spores')pearl(x,y,.053,.073-i*.013);
        else ring(x,y,.053,.069-i*.012,i===1?white:c);
      }break;
  }
}
