import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';

export const price=32000;
const styles=[
  ['noel','Noel','fff3ee','d12136','437dc4','502829'],
  ['rena','Rena','bc7141','186443','a4263d','693925'],
  ['neve','Nevasca','eff6ff','779ae9','b88ee3','4860ac'],
  ['cookie','Gingerbread','cb7c43','cb2731','18866b','aa542d'],
  ['estrela','Estrela','ffe7bf','13553e','52337f','603025']
];
export const natal=styles.flatMap(([key,name,coat,a,b,paw])=>[a,b].map((color,i)=>({
  id:'natal_'+key+(i?'_luz':''),n:name+(i?' · Aurora':''),kind:'natal',key,
  fur:key==='neve'?'#fff7f3':key==='cookie'?'#'+coat:'#'+paw,boot:'#'+paw,fur2:'#'+color,coat:'#'+coat,hat:0,outfit:0
})));
export function missing(d,order){
  const visited=new Set(d.maps||[]);
  return order.filter(id=>!visited.has(id));
}
export function buyNatal(state,order){
  const d=state.d;
  if(state.sandbox||d.natal||!order.length||missing(d,order).length||
    !Number.isFinite(d.coins)||d.coins<price)return false;
  d.natal=true;
  state.addCoins(-price);state.touch();
  return true;
}

// RoleVRGO: metros, +Y para cima, frente -Z. Pivôs compatíveis com CatAvatar.
// Cada perfil descreve altura, raios lateral e frontal, deslocamento X e Z.
export function dressNatal(b,neck,tracked,skin,rgb){
  const fur=rgb(skin.coat),cloth=rgb(skin.fur2),paw=rgb(skin.boot);
  const white=[255,247,243],gold=[255,184,39],honey=[255,230,135],ink=[52,26,43],
    pink=[255,141,143],red=[209,32,46],cream=[255,221,176],frost=[166,218,255];
  const noel=skin.key==='noel',deer=skin.key==='rena',snow=skin.key==='neve',
    cookie=skin.key==='cookie',star=skin.key==='estrela';
  const base=[0,0,0],tail=[0,.4,.13];
  function add(g,c,p=0,pivot=p===4?tail:p?neck:base){
    b.add(g,c,p,pivot,p===4?'tail':undefined);
  }
  function oval(c,x,y,z,w,h,d,p=0,roll=0,pivot=p===4?tail:p?neck:base,n=8){
    add(new T.SphereGeometry(1,n,Math.max(4,n/2)).scale(w,h,d).rotateZ(roll).translate(x,y,z),c,p,pivot);
  }
  function loft(c,rows,p=0,pivot=p===4?tail:p?neck:base,n=14,warp){
    const v=[],idx=[];
    for(let j=0;j<rows.length;j++){
      const [y,w,d,x=0,z=0]=rows[j];
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,offset=warp?warp(a,j):0;
        v.push(x+w*Math.sin(a),y+offset,z-d*Math.cos(a));
        if(j){
          const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n;
          idx.push(l,l+n,r,r,l+n,r+n);
        }
      }
    }
    const last=v.length/3-n;
    for(let i=1;i<n-1;i++)idx.push(0,i,i+1,last,last+i+1,last+i);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setIndex(idx);g.computeVertexNormals();add(g,c,p,pivot);
  }
  function cord(c,path,r,p=1,steps=8){
    const curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)));
    add(new T.TubeGeometry(curve,steps,r,5,false),c,p);
  }
  // Mechas, fitas e plumas seguem uma espinha curva no plano XY.
  // Os dois raios de cada seção permitem pontas finas e dobras largas.
  const tone=(c,k)=>c.map(x=>Math.min(255,x*k));
  const fluff=snow?[227,235,255]:noel?[255,237,234]:star?[255,223,163]:cookie?[224,142,76]:[210,133,78];
  function sweep(c,rows,p=1,n=8){
    const v=[],idx=[],colors=[];
    rows.forEach(([x,y,z,w,d],j)=>{
      const a=rows[Math.max(j-1,0)],e=rows[Math.min(rows.length-1,j+1)];
      const dx=e[0]-a[0],dy=e[1]-a[1],l=Math.hypot(dx,dy)||1;
      for(let i=0;i<n;i++){
        const u=2*Math.PI*i/n,r=w*Math.sin(u);
        v.push(x+r*dy/l,y-r*dx/l,z-d*Math.cos(u));
        colors.push(tone(Array.isArray(c[0])?c[j]:c,.85+.15*Math.cos(u)+.06*Math.sin(u)));
        if(j){
          const k=(j-1)*n+i,h=(j-1)*n+(i+1)%n;
          idx.push(k,k+n,h,h,k+n,h+n);
        }
      }
    });
    const end=v.length/3-n;
    for(let i=1;i<n-1;i++)idx.push(0,i,i+1,end,end+i+1,end+i);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setIndex(idx);g.computeVertexNormals();
    let k=0;add(g,()=>colors[k++],p);
  }
  function tuft(c,points,r,p=1){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    sweep(c,curve.getPoints(6).map(({x,y,z},i)=>{
      const w=r*[.33,.77,1,.94,.69,.32,.022][i];
      return [x,y,z,w,w*.58];
    }),p);
  }
  function badge(x,y,z,r,p){
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,k=i%2?r*.51:r;
      shape[i?'lineTo':'moveTo'](k*Math.sin(a),k*Math.cos(a));
    }
    shape.closePath();
    add(new T.ExtrudeGeometry(shape,{depth:.013,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1}).translate(x,y,z),gold,p);
    oval(honey,x,y,z-.003,r*.36,r*.36,.008,p);
  }
  function flake(x,y,z,r,p){
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,dx=Math.sin(a),dy=Math.cos(a);
      const at=(w,l)=>[x+r*(l*dx+w*dy),y+r*(l*dy-w*dx),z];
      cord(white,[[x,y,z],at(0,1)],.006,p,2);
      cord(white,[at(-.21,.8),at(0,.57),at(.21,.8)],.004,p,3);
    }
  }
  function bow(x,y,z,r,p){
    for(const s of [-1,1])oval(cloth,x+s*r*.69,y,z,r*.71,r*.57,.031,p,s*.43);
    oval(red,x,y,z-.026,r*.43,r*.43,.024,p);
  }
  function bell(x,y,z,r,p){
    loft(gold,[[y-r*.68,r,r,x,z],[y-r*.41,r*.93,r*.93,x,z],[y+r*.42,r*.72,r*.72,x,z],[y+r*.78,r*.25,r*.25,x,z]],p);
    oval(ink,x,y-r*.73,z,r*.27,r*.3,r*.28,p);
    cord(ink,[[x-r*.59,y-r*.421,z-r*.73],[x,y-r*.39,z-r*.96],[x+r*.59,y-r*.421,z-r*.73]],.004,p,6);
    oval(honey,x-r*.28,y+.006,z-r*.72,.008,.014,.008,p);
  }
  // Tunic and articulated boots.
  const suit=deer||cookie?fur:cloth;
  loft(suit,[[.325,.171,.138],[.35,star?.257:.206,.175],[.421,.201,.151],[.59,.152,.134],[.704,.184,.15],[.771,.115,.097]]);
  for(const s of [-1,1]){
    const p=s<0?2:3,x=.096*s,pivot=[x,.34,0];
    const leather=cookie?fur:snow?white:paw;
    loft(deer||cookie?fur:snow?paw:ink,[[.095,.073,.081,x],[.18,.078,.085,x],[.24,.084,.091,x],[.317,.09,.099,x],[.39,.077,.086,x]],p,pivot,14);
    loft(leather,[[.009,.084,.119,x,-.034],[.026,.096,.144,x,-.035],[.065,.096,.151,x,-.037],[.085,.095,.143,x,-.035],
      [.105,.097,.131,x,-.025],[.142,.089,.097,x],[.195,.088,.093,x]],p,pivot,16);
    if(cookie||deer){
      for(const k of [-1,1])oval(tone(leather,.55),x+.033*k,.051,-.168,.004,.024,.005,p,.05*k,pivot);
      if(cookie)loft(white,[[.105,.102,.139,x,-.026],[.13,.098,.127,x,-.019]],p,pivot,24,a=>.012*Math.cos(6*a));
    }else{
      loft(tone(leather,.54),[[.005,.09,.131,x,-.037],[.02,.096,.146,x,-.034],[.037,.096,.145,x,-.035]],p,pivot,16);
      loft(star?gold:white,[[.137,.091,.112,x],[.155,.106,.114,x],[.203,.109,.114,x],[.218,.093,.096,x]],p,pivot,18,a=>.012*Math.cos(6*a));
      oval(star?honey:snow?frost:gold,x,.139,-.114,.021,.024,.012,p,0,pivot);
    }
    const tip=deer?red:star?honey:white;
    sweep(suit,[[s*.129,.696,0,.054,.061],[s*.19,.651,-.008,.083,.094],[s*.244,.559,-.039,.078,.09],[s*.274,.516,-.05,.067,.071]],0,12);
    sweep(tip,[[s*.235,.574,-.031,.081,.092],[s*.255,.551,-.043,.094,.099],[s*.279,.509,-.059,.087,.09]],0,12);
    if(deer||cookie)oval(red,s*.226,.597,-.043,.092,.021,.099,0,s*.51);
    if(!tracked)add(mitten().translate(s*.329,.451,-.09),leather);
  }
  if(star)loft(cloth,[[.317,.271,.205],[.361,.264,.195],[.489,.207,.168],[.639,.166,.149]],0,base,36,(a,j)=>.025*Math.cos(6*a)*(1-j/3));
  if(!deer&&!cookie)for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    oval(star?honey:white,(star?.257:.193)*Math.sin(a),star?.328+.025*Math.cos(6*a):.365+.006*Math.sin(a*5),-(star?.198:.161)*Math.cos(a),.069,.053,.058);
  }
  if(noel){
    loft(ink,[[.485,.19,.155],[.568,.17,.146]]);
    b.rounded(.134,.094,.035,.015,0,.531,-.15,gold);
    b.rounded(.09,.053,.02,.009,0,.531,-.169,ink);
    for(let j=0;j<9;j++)oval(white,.172*Math.sin(j*.698),.719,-.141*Math.cos(j*.698),.078,.043,.065);
    for(const y of [.421,.638])oval(white,0,y,-.146,.023,.071,.022);
  }
  if(deer||star){
    oval(cloth,0,.707,0,.196,.09,.169);
    loft(cloth,[[.553,.245,.189],[.61,.231,.179],[.758,.174,.167]],0,base,20,(a,j)=>j===2?0:.038*Math.cos(a));
    loft(gold,[[.566,.249,.193],[.59,.245,.19]],0,base,20,a=>.038*Math.cos(a));
    if(deer){bell(0,.606,.219,.053,0);oval(cream,0,.51,-.154,.089,.125,.043);bell(0,.632,-.216,.067,0);}
    else {
      badge(0,.666,-.201,.093,0);
      badge(0,.404,-.216,.069,0);
      badge(0,.592,.209,.06,0);
      for(const s of [-1,1]){
        cord(gold,[[0,.658,-.196],[s*.093,.611,-.202],[s*.184,.557,-.139],[s*.242,.565,-.038]],.014,0);
        cord(gold,[[0,.665,-.185],[s*.039,.527,-.18],[s*.148,.376,-.175]],.009,0);
        for(let j=0;j<3;j++)oval(honey,s*(.055+j*.038),.583-j*.065,-.195,.011,.011,.01);
      }
    }
  }
  if(cookie){
    bow(0,.664,.156,.092,0);
    bow(0,.664,-.161,.092,0);
    for(const s of [-1,1]){
      tuft(cloth,[[0,.672,-.182],[s*.055,.601,-.175],[s*.111,.551,-.149]],.026,0);
      cord(cloth,[[0,.664,-.171],[s*.112,.656,-.116],[s*.155,.582,-.05]],.014,0);
      cord(white,[[s*.172,.437,-.08],[s*.145,.409,-.114],[s*.099,.444,-.145],[s*.054,.418,-.166],[0,.441,-.172]],.01,0,10);
    }
    for(const y of [.493,.563])oval([32,123,71],0,y,-.158,.025,.025,.018);
  }
  if(snow){
    oval(paw,0,.706,0,.213,.083,.186,0,-.1,base,16);
    sweep(paw,[[.113,.72,-.121,.06,.03],[.16,.655,-.137,.06,.037],[.181,.541,-.149,.055,.034],[.226,.474,-.148,.056,.027]],0);
    for(let j=0;j<5;j++)cord(paw,[[.176+j*.022,.491,-.148],[.191+j*.023,.426,-.14]],.008,0,2);
    cord(cloth,[[.184,.744,-.08],[.045,.694,-.171],[-.116,.699,-.144],[-.188,.732,-.051]],.022,0,12);
    flake(0,.521,-.162,.078,0);flake(0,.521,.162,.078,0);
  }
  // One continuous spine per tail, with a different taper and curl per costume.
  const root=[[0,.394,.135,.053,.056],[.087,.301,.212,.071,.08],[.173,.232,.254,.091,.092]];
  if(cookie){
    const swirl=[...root,[.261,.183,.274,.098,.102],[.365,.192,.273,.097,.097],
      [.456,.265,.268,.09,.091],[.474,.363,.262,.082,.084],[.44,.454,.257,.081,.085],
      [.363,.498,.254,.078,.077],[.296,.464,.246,.062,.063],[.286,.403,.239,.041,.039],[.311,.371,.238,.011,.012]];
    sweep(fur,swirl,4,12);
    for(const s of [-1,1]){
      cord(white,[[.201,.15,.273+s*.078],[.246,.194,.273+s*.103],[.293,.157,.273+s*.099],[.343,.205,.273+s*.098],[.386,.184,.273+s*.096]],.012,4,14);
      cord(white,[[.458,.304,.26+s*.089],[.474,.419,.26+s*.081],[.389,.492,.26+s*.078],[.301,.454,.26+s*.067],[.301,.394,.26+s*.035]],.012,4,14);
    }
  }else if(deer){
    sweep(fur,[...root,[.269,.211,.26,.119,.112],[.357,.253,.261,.124,.114],[.401,.335,.258,.118,.104],
      [.414,.425,.246,.089,.078],[.4,.502,.232,.046,.044],[.358,.572,.219,.004,.004]],4,14);
    tuft(fluff,[[.337,.246,.269],[.469,.282,.258],[.557,.355,.241]],.062,4);
    for(const z of [.142,.366]){bow(.427,.33,z,.065,4);bell(.45,.258,z,.046,4);}
  }else{
    const rootColor=noel?cloth:snow?frost:gold;
    const tip=star?honey:white;
    const spread=star?.07:snow?.026:0;
    const path=[...root,[.263,.2,.266,.137,.118],[.363,.247,.263,.161,.137],
      [.42,.341,.26,.152,.126],[.43+spread,.449,.245,.119,.11],[.403+spread,.552,.239,.082,.082],
      [.343+spread,.642,.235,.04,.041],[.286+spread,.681,.241,.004,.004]];
    const spline=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)));
    const plume=spline.getPoints(27).map(({x,y,z},i)=>{
      const j=Math.min(8,Math.floor(i/3)),t=i/3-j;
      const radius=k=>path[j][k]*(1-t)+path[j+1][k]*t;
      return [x,y,z,radius(3),radius(4)];
    });
    sweep(plume.map((_,i)=>i<17?rootColor:tip),plume,4,12);
    for(let i=0;i<3;i++){
      const y=.29+i*.084;
      tuft(i===0?rootColor:tip,[[.409,y,.242],[.529+spread,y+.064,.236],[.567+spread,y+.14,.219]],.069,4);
    }
    for(const z of [.118,.412]){
      if(star)badge(.371,.274,z,.09,4);
      if(snow)flake(.371,.274,z,.068,4);
      for(const x of [.336,.432,.512])tuft(tip,[[x,.491,z*.66+.085],[x-.012,.439,z*.85+.038],[x-.041,.363,z]],.035,4);
    }
  }
  // Front and back of the head share one cheek and jaw profile.
  loft(fur,[[.745,.045,.043],[.754,.122,.121],[.78,.19,.163],[.826,.246,.191],[.894,.281,.209],
    [.951,.275,.218],[1.012,.267,.22],[1.075,.254,.205],[1.127,.214,.173],[1.165,.139,.112],[1.177,.032,.042]],1,neck,28);
  for(const s of [-1,1]){
    const short=noel&&s<0;
    if(!short){
      const tip=deer?1.359:1.308;
      sweep(fur,[[s*.143,1.014,.014,.116,.094],[s*.193,1.11,.019,.113,.085],
        [s*.223,1.19,.023,.088,.059],[s*.259,tip-.039,.034,.034,.031],[s*.284,tip,.036,.005,.006]],1,12);
      sweep(cookie?cream:[251,160,146],[[s*.178,1.094,-.063,.064,.017],[s*.209,1.15,-.055,.067,.021],
        [s*.254,tip-.048,-.007,.006,.006]]);
      tuft(fluff,[[s*.192,1.074,-.088],[s*.229,1.117,-.092],[s*.247,1.155,-.084]],.027);
    }
    for(let j=0;j<2;j++){
      const y=.984-j*.093;
      tuft(j?fluff:fur,[[s*.19,y,-.021],[s*.265,y-.073,-.044],[s*(j?.319:.352),y-.098,-.059]],j?.065:.076);
      tuft(fur,[[s*.167,y,.092],[s*.24,y-.067,.098],[s*.295,y-.121,.088]],.052);
    }
    const x=.115*s;
    if(cookie||(noel&&s===1)){
      tuft(ink,[[x-.061,.924,-.206],[x,.973,-.225],[x+.061,.924,-.206]],.015);
    }else{
      const iris=snow?[92,145,221]:deer?[162,79,44]:star?[148,84,51]:[167,40,56];
      oval(ink,x,.944,-.2,.057,.082,.024,6,-s*.1,neck,16);
      oval(iris,x,.918,-.219,.046,.047,.012,6,0,neck,12);
      oval(ink,x,.956,-.226,.032,.051,.01,6);
      oval(white,x+.02,.979,-.235,.016,.02,.006,6);
      oval(white,x-.019,.9,-.231,.009,.007,.005,6);
      tuft(ink,[[s*.055,.999,-.217],[s*.124,1.023,-.219],[s*.189,1.007,-.193]],.015,6);
      if(deer||star)tuft(ink,[[s*.145,1.005,-.211],[s*.18,1.014,-.19],[s*.208,1.039,-.17]],.013,6);
    }
    oval(pink,s*.166,.874,-.172,.047,.018,.013,1,-s*.13);
    for(let j=0;j<2;j++)oval(white,s*(.154+j*.017),.877,-.185,.003,.009,.003,1,-.39);
  }
  oval(deer?red:ink,0,.902,-.221,deer?.035:.015,deer?.027:.009,deer?.029:.009,1);
  if(deer)oval(white,.011,.912,-.247,.009,.006,.004,1);
  if(noel||deer||cookie){
    sweep([115,38,55],[ [0,.812,-.196,.012,.005],[0,.819,-.201,.029,.006],[0,.839,-.207,.043,.006],[0,.868,-.214,.049,.005],[0,.871,-.213,.042,.002] ]);
    oval(pink,0,.833,-.214,.03,.016,.004,1);
    for(const s of [-1,1])cord(ink,[[0,.88,-.22],[s*.027,.868,-.22],[s*.057,.884,-.209]],.005,1,5);
  }else cord(ink,[[-.032,.877,-.212],[0,.865,-.216],[.034,.878,-.212]],.005);
  if(!cookie){
    const dir=star?-1:1;
    tuft(fluff,[[-.056*dir,1.144,-.129],[.047*dir,1.098,-.208],[.154*dir,1.046,-.226],[.265*dir,snow?1.012:1.049,-.165]],.081);
    tuft(fur,[[-.045*dir,1.133,-.161],[-.132*dir,1.085,-.188],[-.23*dir,1.018,-.142]],.055);
    tuft(fluff,[[.055*dir,1.097,-.188],[.138*dir,1.024,-.225],[.229*dir,.99,-.174]],.039);
    if(snow)tuft(fur,[[0,1.126,0],[.027,1.21,.002],[.01,1.257,0]],.034);
  }
  if(noel){
    sweep(cloth,[[.027,1.083,0,.228,.198],[.003,1.16,0,.222,.191],[-.056,1.228,0,.17,.152],
      [-.143,1.254,.008,.112,.117],[-.23,1.221,.006,.087,.097],[-.307,1.137,-.015,.053,.067],[-.358,.977,-.045,.022,.024]],1,18);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      oval(white,.247*Math.sin(a),1.126+.052*Math.sin(a),-.184*Math.cos(a),.065,.056+.006*Math.sin(3*a),.063,1,.18);
    }
    oval(white,-.358,.946,-.058,.081,.082,.077,1);
    for(let i=0;i<7;i++)oval(white,-.358+.057*Math.sin(i*.898),.946+.057*Math.cos(i*.898),-.066,.035,.036,.041,1);
  }else if(deer){
    for(const s of [-1,1]){
      for(const a of [-1,1])oval(red,s*.276+a*.032,.935,-.118,.04,.029,.028,1,a*.59);
      oval(cream,s*.074,1.068,-.219,.012,.018,.006,1);
      cord(paw,[[s*.099,1.105,0],[s*.106,1.217,0],[s*.185,1.318,0],[s*.181,1.39,0]],.026);
      cord(paw,[[s*.134,1.252,0],[s*.067,1.302,0],[s*.063,1.345,0]],.022);
      for(const [x,y] of [[.181,1.39],[.063,1.345]])oval(paw,s*x,y,0,.026,.028,.026,1);
      bell(s*.268,.872,-.118,.042,1);
    }
  }else if(snow){
    cord(paw,[[-.27,.986,0],[-.19,1.142,-.094],[0,1.206,-.128],[.19,1.142,-.094],[.27,.986,0]],.024,1,14);
    for(const s of [-1,1]){
      oval(cloth,s*.254,.979,-.079,.083,.114,.092,1);
      flake(s*.254,.979,-.17,.069,1);
    }
  }else if(cookie){
    for(const s of [-1,1]){
      oval(cream,s*.083,1.069,-.196,.014,.019,.008,1);
      oval(cream,s*.114,1.041,-.203,.008,.009,.007,1);
    }
    for(let i=0;i<6;i++)oval(white,-.019-i*.038,1.142-i*.022,-.144,.039,.042,.042,1);
    oval([24,112,63],-.188,1.151,-.125,.079,.031,.04,1,.32);
    for(const x of [-.167,-.109])oval(red,x,1.134,-.174,.041,.041,.036,1);
  }else{
    cord(gold,[[-.245,1.082,-.076],[-.089,1.145,-.189],[.12,1.11,-.196],[.262,1.018,-.065]],.016);
    badge(.086,1.164,-.217,.089,1);
  }
}

export function mitten(){
  const parts=[new T.SphereGeometry(1,12,8).scale(.078,.081,.077)];
  for(let i=-1;i<=1;i++)parts.push(new T.SphereGeometry(1,8,4)
    .scale(.028,.035,.036).translate(i*.038,-.044+.009*Math.abs(i),-.049));
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
