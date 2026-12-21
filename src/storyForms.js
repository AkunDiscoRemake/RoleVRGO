import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {costumeMesh} from './costumeMesh.js';

// Desenhos da Jeny. Frente em +Z, pés em Y=0, uma malha por personagem.
const cache=new Map();
const rgb=h=>[h>>16,h>>8&255,h&255];
const [white,ink,red,coal,rose,peach,indigo,gold,ice,steel,azure,plum,lilac,boot,violet,cream]=
 [0xfffbff,0x141123,0xff003e,0x2d2426,0xff374c,0xff907b,0x7770ff,0xffcf67,0xc7e8ff,0x45668e,0x1885ec,0x483272,0xe5ccff,0x815240,0x6300ec,0xffef99].map(rgb);
export const jenySkins=['Picadeiro','Faísca','Neblina','Lilás'].map((n,i)=>({
 id:['jeny_circo','jeny_faisca','jeny_neblina','jeny_lilas'][i],n,jeny:i,free:true,
 fur:['#fffbff','#c7e8ff','#815240','#fffbff'][i],fur2:['#ff907b','#1885ec','#483272','#6300ec'][i],eyes:'#483272'
}));
export function storyForm(id,avatar=null,tracked=false){
 let joint=0;
 if(!avatar&&id!==4&&id!==5)throw Error('Forma exclusiva de avatar');
 if(!avatar&&cache.has(id))return cache.get(id);
 const clown=id===0,bolt=id===1,wolf=id===2,bunny=id===3,boss=id===4;
 const pos=[],normal=[],color=[],indices=[];
 const {oval,sweep,loft,cord,tuft,add}=costumeMesh({add(g,c,part){
   if(avatar){
     const j=part===4?4:joint;
     const pivot=[[0,0,0],[0,.846,0],[-.091,.456,0],[.091,.456,0],[0,.46,.1]][j];
     g.rotateY(Math.PI);
     avatar.add(g,typeof c==='function'?(x,y,z)=>c(-x,y,-z):c,j,pivot,j===4?'tail':undefined);
     return;
   }
   const {position:p,normal:n}=g.attributes,start=pos.length/3;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     pos.push(x,y,z);normal.push(n.getX(i),n.getY(i),n.getZ(i));
     color.push(...(typeof c==='function'?c(x,y,z):c));
   }
   for(let i=0;i<(g.index?.count||p.count);i++)indices.push(start+(g.index?g.index.getX(i):i));
 }},[0,0,0]);
 function box(c,x,y,z,w,h,d,r=.02,a=0){
   add(new RoundedBoxGeometry(w,h,d,1,r).rotateZ(a).translate(x,y,z),c);
 }
 function badge(c,z,pts){
   const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
   shape.closePath();add(new T.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:false}).translate(0,0,z),c);
 }
 if(id===5){
   const dark=rgb(0x21191f);
   loft(dark,[[.318,.104,.093],[.515,.129,.104],[.672,.183,.122],[.715,.118,.096]]);
   box(dark,0,.836,0,.441,.324,.31,.088);
   for(const s of [-1,1]){
     const x=s*.072;
     sweep(dark,[[s*.112,.953,0,.065,.066],[s*.178,1.026,0,.084,.058],[s*.254,1.056,0,.05,.044],[s*.337,1.021,0,.002,.003]]);
     tuft(dark,[[s*.14,.823,0],[s*.246,.835,0],[s*.368,.877,0]],.058);
     tuft(red,[[s*.127,.75,.051],[s*.208,.726,.056],[s*.308,.629,.064]],.037);
     oval(red,x,.867,.155,.061,.052,.016);
     sweep(red,[[x,.867,.16,.033,.011],[x*.94,.808,.157,.018,.01],[x*.84,.746,.149,.009,.005]]);
     box(dark,x,.201,0,.134,.39,.145,.049);
     oval(red,x,.037,.052,.068,.037,.074);
     sweep(dark,[[s*.121,.65,.008,.055,.051],[s*.184,.554,.025,.065,.066],[s*.198,.294,.044,.053,.059]],0);
     for(let k=-1;k<=1;k++)tuft(red,[[s*.2+k*.032,.321,.052],[s*.206+k*.032,.269,.068],[s*.185+k*.032,.216,.104]],.023);
     for(const y of [.532,.602])tuft(red,[[s*.126,y,.042],[s*.09,y-.02,.088],[s*.063,y+.004,.092]],.015);
   }
   cord(red,[[-.045,.755,.158],[-.027,.786,.16],[0,.751,.161],[.027,.786,.16],[.045,.755,.158]],.007,0,12);
   cord(dark,[[0,.38,-.07],[.216,.141,-.14],[.36,.119,-.118],[.424,.206,-.103],[.38,.334,-.092]],.011,0,18);
   tuft(red,[[.379,.322,-.092],[.339,.411,-.08],[.38,.509,-.082],[.483,.539,-.087]],.037,4);
   tuft(red,[[.336,.418,-.08],[.386,.384,-.078],[.461,.401,-.077]],.028,4);
 }else{
 const panel=(x,y)=>[white,ice,steel,azure][(Math.floor((x+.4)*7)+Math.floor(y*9)*3+12)%4];
 const coat=boss?coal:bolt?panel:clown?x=>x<0?peach:indigo:wolf?plum:violet;
 const fur=boss?coal:bolt?x=>x<-.02?ice:white:white;
 const width=boss?.236:.168;
 loft(coat,[[.456,.175,.124],[.5,.18,.138],[.64,width*.88,.122],[.806,width*1.1,.153],[.854,width,.132],[.88,.1,.094]],0,undefined,20);
 joint=1;
 box(fur,0,1.035,0,.477,.376,.351,bolt?.071:.117);
 for(const s of [-1,1]){
   const x=s*.091;
   joint=s>0?2:3;
   const pants=clown?(u)=>Math.abs(u)<.058?gold:Math.abs(u)<.13?peach:indigo:
    bolt?panel:wolf?[35,23,57]:bunny?(u,y)=>y<.16?violet:y<.266?indigo:y<.369?lilac:[169,131,250]:coal;
   loft(pants,[[.066,.094,.117,x],[.115,clown?.124:.102,.122,x],[.32,.082,.107,x],[.499,.088,.106,x]],0,undefined,20);
   box(boss?coal:wolf?boot:bolt?ice:white,x,.059,.025,.178,.119,.24,.045);
   if(!boss)for(let j=-1;j<=1;j++)oval(wolf?boot:bolt?ice:white,x+j*.048,.042,.125,.035,.04,.042);
   joint=1;
   if(!bunny){
     const ex=wolf?.129:.257;
     sweep([fur===coal?coal:white,boss?coal:wolf?plum:bolt?ice:white,boss?red:wolf?plum:clown?(s<0?rose:gold):ice,boss?red:clown?(s<0?gold:indigo):wolf?white:ice],
       [[s*.13,1.126,0,.088,.089],[s*.161,1.191,0,.098,.082],[s*ex*.92,1.309,0,.041,.04],[s*ex,1.382,0,.002,.003]],1,12);
     if(wolf)tuft(indigo,[[s*.12,1.342,0],[s*.145,1.37,0],[s*.207,1.387,0]],.021);
   }
   for(const k of [-1,1]){
     tuft(boss?coal:clown?rose:bolt?ice:wolf?plum:white,
       [[s*.158,.987,0],[s*.252,.98+k*.028,0],[s*(boss?.388:.329),.982+k*.099,0]],.056);
   }
   if(!boss&&!tracked){
     joint=0;
     const paw=wolf?boot:bolt?(s<0?steel:ice):white;
     oval(paw,s*.325,.585,.082,.086,.091,.092,0,0,undefined,12);
     for(let j=-1;j<=1;j++)oval(bolt&&s<0?azure:paw,s*.325+j*.036,.558,.155,.023,.033,.019);
   }
   joint=1;
   if(boss){
     const w=s<0?1.19:.92;
     sweep([coal,coal,red,coal,coal,red,coal,coal],[[.18,.795,.01,.068],[.266,.762,.005,.091],[.281,.677,0,.073],[.29,.635,0,.077],[.309,.571,.008,.079],[.322,.52,.033,.066],[.33,.471,.061,.083],[.334,.375,.092,.088]].map(([u,y,z,r])=>[s*u,y,z,r*w,r]),0,12);
     for(let j=-1;j<=1;j++){
       const u=.337+j*.059;
       sweep(red,[[s*u,.411,.109,.026,.037],[s*u,.352,.143,.039,.045],[s*(u+.01),.291,.176,.027,.03],[s*(u-.009),.226-.026*j,.194,.002,.002]]);
     }
     tuft(coal,[[s*.15,.8,0],[s*.256,.832,0],[s*.428,.868,0]],.062);
     tuft(red,[[s*.192,1.041,0],[s*.288,1.095,0],[s*.318,1.166,0],[s*.287,1.19,0]],.046);
     tuft(red,[[s*.159,.947,.05],[s*.226,.91,.057],[s*.315,.799,.05]],.038);
     oval(red,x,1.05,.176,.081,.086,.029);
     box(red,x,.979,.179,.033,.118,.022,.007);
     for(let j=0;j<3;j++)box(ink,x,1.05,.206,.012,.057,.01,.003,j*Math.PI/3);
     oval(white,x+.004,1.057,.215,.006,.006,.004);
     for(let j=0;j<2;j++)tuft(red,[[s*.055,.703-.139*j,.132],[s*.127,.659-.131*j,.102],[s*.192,.72-.121*j,.063]],.032);
     badge(red,.113,[[x-.046,.284],[x+.046,.284],[x+.019,.222],[x+.047,.158],[x-.047,.158],[x-.022,.222]]);
   }else if(bolt){
     oval(ink,x,1.052,.181,.092,.052,.024,0,s*.48);
     oval(white,x,1.053,.204,.016,.017,.006);
     box(steel,s*.06,1.132,.179,.079,.035,.017,.006,s*.39);
     joint=s>0?2:3;
     oval(ink,x,.246,.111,.06,.061,.018);
     oval(white,x,.246,.13,.021,.021,.008);
     joint=1;
     for(const k of [-1,1])cord(steel,[[s*.171,1.006,.13],[s*.28,1.01,.11],[s*.31,1.04,.1],[s*.342,.988,.1],[s*.39,1.033,.09],[s*.425,1.015,.08]].map(([u,y,z])=>[u,y+k*.034,z]),.005);
   }else{
     const h=bunny?.091:.076;
     oval(ink,x,1.046,.174,.071,h+.006,.019);
     oval(bunny?cream:white,x,1.046,.181,.065,h,.019);
     oval(ink,x+(clown?.021:0),1.046,.201,clown?.018:.006,clown?.034:.026,.006);
     if(bunny){
       tuft(ink,[[x,1.005,.183],[s*.139,.986,.18],[s*.186,.936,.154]],.015);
       sweep([white,white,white,lilac,white],[[s*.134,1.193,-.056,.055,.055],[s*.226,1.066,-.085,.075,.053],[s*.22,.818,-.095,.067,.051],[s*.213,.57,-.085,.066,.047],[s*.213,.405,-.082,.035,.04]]);
       for(let j=0;j<3;j++)oval(violet,s*(.154+j*.014),1.03,.17,.004,.017,.005,0,-.53);
     }
   }
 }
 if(boss){
   badge(red,.177,[[-.164,.951],[.164,.951],[.106,.868],[-.106,.868]]);
   badge(ink,.19,[[-.069,.882],[-.063,.931],[-.025,.904],[0,.932],[.023,.906],[.068,.931],[.06,.882]]);
   badge(red,.154,[[0,.703],[-.075,.797],[-.03,.841],[.006,.786],[.05,.848],[.079,.812],[.046,.714]]);
   cord(lilac,[[.02,.495,-.103],[.345,.238,-.186],[.552,.323,-.143],[.473,.554,-.133],[.561,.632,-.107]],.014,0,22);
   badge(red,-.085,[[.55,.597],[.485,.695],[.527,.715],[.557,.684],[.581,.736],[.623,.721],[.62,.68]]);
 }else{
   cord(ink,[[-.081,.936,.177],[0,bolt?.955:wolf?.939:.912,.178],[.085,.934,.177]],.006);
   if(clown||bolt||bunny){
     badge(ink,.18,[[.025,.92],[.059,.932],[.047,.89]]);
     badge(white,.19,[[.032,.921],[.054,.927],[.046,.9]]);
   }
   if(clown){
     oval(rose,0,1.008,.209,.074,.072,.067,0,0,undefined,14);
     for(let j=-2;j<=2;j++)oval(red,j*.054,1.178+.024*Math.cos(j),.137,.057,.052,.061);
     joint=0;
     for(let j=0;j<14;j++){
       const a=j*Math.PI/7;
       oval(j%2?gold:cream,.18*Math.sin(a),.853,.14*Math.cos(a),.044,.059,.043);
     }
     for(const y of [.58,.733])oval(gold,0,y,.146,.033,.04,.017);
     for(let i=0;i<5;i++)oval(cream,.11+.023*Math.sin(i*1.257),.762+.023*Math.cos(i*1.257),.124,.016,.018,.012);
     oval(rose,.11,.762,.143,.014,.015,.008);
     sweep(white,[[0,.488,-.091,.042,.044],[.151,.351,-.156,.053,.057],[.246,.278,-.145,.066,.06],[.33,.244,-.12,.071,.058],[.402,.249,-.1,.066,.05],[.46,.302,-.085,.05,.04],[.48,.357,-.07,.033,.031],[.47,.398,-.057,.021,.026]],4);
     oval(rose,.47,.398,-.057,.036,.041,.04);
   }else if(bolt){
     joint=0;
     box(steel,.07,.766,.147,.174,.126,.029);
     badge(azure,.166,[[.069,.715],[.012,.8],[.052,.807],[.072,.772],[.089,.809],[.13,.805]]);
     box(steel,0,.992,.177,.048,.019,.012);
     sweep([steel,ice,azure,steel,ice],[[0,.459,-.08,.04,.04],[.218,.29,-.147,.062,.058],[.4,.297,-.119,.065,.052],[.391,.421,-.101,.043,.037],[.447,.473,-.078,.018,.023]],4,5);
     badge(ice,-.08,[[.38,.418],[.365,.513],[.481,.561],[.495,.461]]);
   }else if(wolf){
     tuft(white,[[-.099,1.211,.11],[.022,1.15,.178],[.131,1.062,.2],[.255,1.051,.136]],.084);
     joint=0;
     for(const s of [-1,1])for(let i=0;i<4;i++)
       tuft(lilac,[[s*.135,.839-i*.079,.087],[s*.072,.784-i*.079,.131],[s*.123,.721-i*.078,.114]],.064);
     sweep([plum,plum,plum,plum,white,white,white,white,white],[[0,.49,-.096,.046,.055],[.22,.371,-.135,.088,.094],[.295,.291,-.12,.108,.089],[.36,.247,-.101,.112,.086],[.445,.226,-.09,.111,.088],[.514,.263,-.09,.101,.08],[.552,.33,-.09,.081,.067],[.554,.4,-.09,.042,.041],[.508,.464,-.09,.002,.003]],4,12);
     tuft(white,[[.389,.27,-.055],[.472,.355,-.04],[.422,.416,-.05]],.044,4);
   }else{
     tuft(white,[[.089,1.187,.06],[-.04,1.226,.086],[-.181,1.178,.118]],.04);
     joint=0;
     cord(cream,[[0,.471,.14],[0,.618,.124],[0,.815,.154]],.012,0);
     box(gold,-.013,.79,.17,.022,.049,.018,.003,-.45);
     for(const s of [-1,1])box(violet,s*.09,.437,0,.175,.137,.243,.026);
     oval(white,.144,.524,-.163,.082,.073,.074);
   }
 }
 }
 if(avatar)return;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 g.setAttribute('color',new T.BufferAttribute(new Uint8Array(color),3,true));
 g.setIndex(indices);g.scale(.78,.78,.78);g.userData.shared=true;
 cache.set(id,g);return g;
}
