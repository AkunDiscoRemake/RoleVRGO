import * as T from 'three';

const {sin,cos,PI,pow,abs}=Math, tau=PI*2;
const signed=(x,p)=>Math.sign(x)*pow(abs(x),p);
const plum=0x482342,rose=0xc63869,petal=0xff8fa3,cream=0xffedd0,gold=0xf5ad44;
const skin=0xffbb8d,hair=0xd1bedb,white=0xfff6ef,ink=0x291832;

// Indexed surface patches. Weld the longitudinal seam so the highlights
// follow the contours of the face, textile folds and swept locks.
class Sculpt {
  constructor(decor=false){this.decor=decor;}
  xyz=[]; colors=[]; index=[];
  patch(c,n,m,sample,closed=true){
    const base=this.xyz.length/3,stride=closed?n:n+1,color=new T.Color(c);
    for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
      const [x,y,z,k=1]=sample(i/n,j/m,j);
      this.xyz.push(x,y,z);this.colors.push(color.r*k,color.g*k,color.b*k);
      if(j<m&&i<n){
        const a=base+j*stride+i,b=base+j*stride+(i+1)%stride;
        this.index.push(a,a+stride,b,b,a+stride,b+stride);
      }
    }
  }
  loft(c,rows,modify,n=32){
    this.patch(c,n,rows.length-1,(u,v,j)=>{
      const [y,w,d,z=0,x=0]=rows[j],a=u*tau;
      const p=[x+w*sin(a),y,z-d*cos(a),.82+.18*v];
      return modify?modify(p,a,j):p;
    });
  }
  puff(c,x,y,z,w,h,d,roll=0,power=1,n=12){
    if(this.decor)n=Math.max(6,Math.round(n*.34)*2);
    this.patch(c,n,Math.max(this.decor?4:6,n/2),(u,v)=>{
      const a=u*tau,b=(v-.5)*PI,r=pow(cos(b),power);
      const dx=w*r*signed(sin(a),power),dy=h*signed(sin(b),power);
      return [x+dx*cos(roll)-dy*sin(roll),y+dy*cos(roll)+dx*sin(roll),z-d*r*signed(cos(a),power),.82+.18*v];
    });
  }
  sweep(c,path,r,steps=12,n=7){
    if(this.decor){steps=Math.max(2,Math.ceil(steps*.73));n=Math.min(n,5);}
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    const frames=curve.computeFrenetFrames(steps,false);
    const centers=curve.getSpacedPoints(steps);
    this.patch(c,n,steps,(u,v,j)=>{
      const a=u*tau,size=typeof r==='function'?r(v):r;
      const p=centers[j].clone().addScaledVector(frames.normals[j],size*cos(a)).addScaledVector(frames.binormals[j],-size*sin(a));
      return [p.x,p.y,p.z,.92+.08*sin(a)];
    });
  }
  flower(x,y,z,r,c=petal){
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      this.puff(c,x-sin(a)*r*.57,y+cos(a)*r*.57,z,r*.34,r*.57,r*.23,a,1,6);
    }
    this.puff(gold,x,y,z-.18*r,.37*r,.37*r,.24*r,0,1,8);
  }
  mesh(add){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.index);g.computeVertexNormals();
    return add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  }
}
const taper=r=>t=>r*(.025+.975*pow(sin(t*PI),.51));
function portrait(b){
  // Cheekbones, chin, bridge of the nose and eye sockets in one continuous skin.
  const profile=[[1.27,.007,.01,-.15],[1.285,.114,.152,-.155],[1.32,.201,.23,-.138],
    [1.372,.292,.30,-.106],[1.44,.37,.359,-.073],[1.51,.425,.398,-.054],
    [1.56,.434,.409,-.041],[1.62,.428,.419,-.028],[1.685,.435,.424,-.02],
    [1.76,.452,.435,-.008],[1.85,.459,.438],[1.953,.42,.40],[2.05,.331,.315],[2.123,.17,.19],[2.15,.001,.001]];
  b.loft(skin,profile,([x,y,z],a)=>{
    const spot=(cx,cy,w,h)=>Math.exp(-(((abs(x)-cx)/w)**2+((y-cy)/h)**2));
    const cheek=spot(.238,1.51,.127,.089),eye=spot(.172,1.651,.09,.068);
    if(cos(a)>0)z+=.018*eye-.041*cheek-.051*spot(0,1.58,.076,.105);
    return [x,y,z,.97-.08*eye];
  },48);
  b.loft(hair,[[1.423,.15,.11,.24],[1.51,.387,.244,.215],[1.71,.502,.355,.139],[1.879,.528,.439,.065],[2.017,.461,.407,.034],[2.112,.329,.32,.04],[2.16,.004,.004,.055]],
    ([x,y,z,k],a)=>[x*(1+.018*cos(17*a)),y,z+.009*sin(17*a),k],48);
  b.loft(0xbba5ce,[[2.015,.07,.08,.14],[2.12,.241,.21,.162],[2.255,.304,.252,.162],[2.363,.254,.229,.155],[2.442,.157,.158,.137],[2.472,.003,.003,.136]],
    ([x,y,z,k],a,j)=>[x*(1+.05*cos(10*a+j)),y,z+.016*cos(10*a+j),k],48);
  for(const s of [-1,1]){
    b.puff(skin,s*.425,1.541,-.013,.088,.119,.075);
    b.puff(0xff886c,s*.46,1.54,-.069,.037,.059,.019);
    b.puff(gold,s*.466,1.433,-.056,.04,.047,.035);
    b.puff(cream,s*.465,1.4,-.063,.03,.043,.032);
    for(let i=0;i<4;i++){
      const path=[[0,1.973+i*.031,-.375+i*.034],[s*.174,1.945+i*.04,-.397+i*.028],
        [s*.374,1.866+i*.052,-.305+i*.031],[s*.456,1.745+i*.053,-.18+i*.028],[s*.439,1.572+i*.051,-.081+i*.017]];
      b.sweep([0xe1d1e6,0xf1e4ee,0xdac9e4,0xcfbadd][i],path,taper(.089),18,9);
      b.sweep(white,path.map(([x,y,z])=>[x+s*.017,y+.024,z-.069]),taper(.007),15,4);
    }
    b.sweep(0x784467,[[s*.083,1.764,-.453],[s*.158,1.79,-.424],[s*.28,1.774,-.357]],taper(.019));
    const x=s*.172;
    b.puff(white,x,1.639,-.403,.077,.085,.036);
    b.puff(0x704334,x,1.645,-.436,.052,.068,.017);
    b.puff(ink,x,1.652,-.448,.038,.052,.013);
    b.puff(white,x-.016,1.674,-.462,.014,.017,.007);
    b.puff(cream,x+.017,1.625,-.461,.008,.008,.004);
    b.sweep(ink,[[s*.103,1.681,-.431],[s*.178,1.72,-.428],[s*.237,1.695,-.408],[s*.264,1.709,-.39]],taper(.012));
    b.puff(0xfa836d,s*.27,1.508,-.41,.066,.032,.014,-s*.22);
    for(let i=0;i<3;i++)b.puff(cream,s*(.246+i*.018),1.51+.008*(i%2),-.425,.005,.005,.005,0,1,6);
    const rim=Array.from({length:17},(_,i)=>{
      const a=tau*i/16;return [s*(.19+.163*cos(a)),1.615+.134*sin(a)+.019*cos(a),-.493+.055*cos(a)];
    });
    b.sweep(plum,rim,.017,32,8);
    b.sweep(gold,rim.slice(9,16).map(([x,y,z])=>[x,y,z-.014]),.009,14,6);
    b.sweep(plum,[[s*.35,1.646,-.436],[s*.421,1.66,-.242],[s*.463,1.628,-.02]],.012);
    b.puff(gold,s*.357,1.657,-.451,.022,.023,.019);
  }
  b.puff(0xffa37b,0,1.545,-.519,.074,.056,.067);
  b.sweep(plum,[[-.037,1.61,-.549],[0,1.631,-.558],[.037,1.61,-.549]],.012);
  b.sweep(0x772b4c,[[-.107,1.445,-.427],[-.045,1.411,-.437],[.025,1.405,-.44],[.111,1.448,-.425]],taper(.012));
  b.sweep(0xf07d77,[[-.047,1.388,-.419],[.007,1.38,-.423],[.043,1.391,-.418]],taper(.009));
  b.flower(.38,1.964,-.387,.116,rose);
  b.flower(.464,1.875,-.304,.066,cream);
}
function dress(b){
  b.puff(skin,0,1.244,0,.178,.168,.158);
  const rows=[[.207,.01,.01],[.211,.505,.389],[.234,.536,.411],[.28,.526,.407],[.35,.51,.398],[.51,.474,.371],[.7,.389,.315],[.81,.323,.264],[.87,.329,.269],[1.01,.367,.302],[1.12,.381,.283],[1.188,.325,.242],[1.216,.193,.17],[1.225,.01,.01]];
  function fold([x,y,z,k],a){
    const wave=1+Math.max(0,.84-y)*.079*cos(14*a);
    return [x*wave,y,z*wave,k];
  }
  b.loft(0x822962,rows,fold,60);
  for(const y of [.266,.303])b.loft(y<.28?gold:petal,[[y,.537,.418],[y+.016,.535,.417]],fold,60);
  // Tailored apron follows the skirt, with a scalloped embroidered edge.
  b.patch(cream,36,8,(u,v,j)=>{
    const a=(u-.5)*(j>5?1.12:2.03),[y,w,d]=rows[j+4];
    return [sin(a)*(w+.031),y-(j===0?.027*cos(18*PI*u):0),-cos(a)*(d+.031),.94+.06*cos(8*PI*u)];
  },false);
  b.loft(rose,[[.789,.357,.301],[.859,.35,.304]],null,40);
  for(const s of [-1,1]){
    b.puff(white,.137*s,1.169,-.229,.17,.076,.077,s*.38);
    b.puff(rose,s*.137,.815,.318,.156,.082,.052,s*.23);
    b.sweep(rose,[[0,.82,.333],[s*.116,.659,.357],[s*.19,.497,.387]],taper(.054));
    b.sweep(0xd58360,[[s*.047,.668,-.363],[s*.123,.586,-.373],[s*.223,.659,-.304]],.008);
    b.flower(.146*s,.52,-.383,.066,rose);
  }
  b.flower(0,1.116,-.323,.063,rose);
  b.flower(0,.565,-.405,.046,petal);
}
export function makeGranny(add){
  const torso=new Sculpt(),face=new Sculpt();
  dress(torso);portrait(face);
  const root=torso.mesh(add),head=face.mesh(add),limbs=[];
  function attach(obj,x,y,z){
    obj.geometry.translate(-x,-y,-z);obj.position.set(x,y,z);root.add(obj);
  }
  attach(head,0,1.26,0);
  for(const s of [-1,1]){
    const sleeve=new Sculpt(),foot=new Sculpt();
    sleeve.sweep(rose,[[s*.23,1.121,0],[s*.395,1.076,0],[s*.483,.892,-.021],[s*.494,.78,-.143]],v=>.089+.056*sin(PI*v),14,12);
    sleeve.sweep(cream,[[s*.49,.819,-.098],[s*.495,.773,-.15]],.108,4,12);
    sleeve.puff(skin,s*.495,.731,-.203,.087,.088,.105);
    sleeve.puff(skin,s*.433,.731,-.228,.049,.07,.054);
    for(let i=0;i<3;i++)sleeve.puff(skin,s*(.458+i*.037),.68,-.251,.028,.056,.046);
    foot.puff(cream,s*.189,.211,0,.086,.158,.084);
    foot.puff(plum,s*.189,.098,-.061,.132,.103,.207,0,.75);
    foot.puff(rose,s*.189,.166,-.142,.118,.032,.035);
    foot.puff(gold,s*.188,.19,-.153,.034,.024,.026);
    const arm=sleeve.mesh(add),shoe=foot.mesh(add);
    attach(arm,s*.305,1.126,0);attach(shoe,s*.189,.33,0);
    limbs.push({s,arm,shoe});
  }
  root.userData.pose=(time,walking,paused)=>{
    const stride=walking?sin(9*time):0;
    head.rotation.set(.05*sin(time*3),.124*sin(time*2),paused?.19:.032*sin(time*4));
    for(const {s,arm,shoe} of limbs){
      arm.rotation.x=s*stride*.59+(paused?1.14:.12);
      shoe.rotation.x=-s*stride*.66;
      shoe.position.y=.33+.07*Math.max(0,s*stride);
    }
  };
  return root;
}

// Interior furnishings are batched by wall. Decorative folds have no collision.
function windows(b,s){
  const oak=0x784258,linen=0xffd598;
  for(const x of [-6,0,6]){
    const arc=(t,r=1.51)=>[x+r*sin(t),2.727+r*.854*cos(t),s*9.59];
    const top=Array.from({length:17},(_,i)=>arc((i/16-.5)*PI));
    b.patch(0x7cdbff,22,1,(u,v)=>{
      const a=PI*(u-.5);
      return [x+1.52*sin(a),1.05+v*(1.68+1.3*cos(a)),s*9.735,1.16-.29*v];
    },false);
    for(const a of [-1,1]){
      b.puff(0x7dbead,x+a*.75,1.26,s*9.69,.78,.55,.028,-a*.24,1,18);
      b.puff(0xc7ebba,x+a*.46,1.17,s*9.65,.91,.34,.026,0,1,16);
      b.puff(white,x+a*.72,2.76,s*9.692,.335,.082,.027);
      b.puff(white,x+a*.76,2.825,s*9.69,.184,.126,.03);
    }
    b.puff(0xffeb89,x+.47,3.412,s*9.68,.205,.205,.031,0,1,20);
    const frame=[[x-1.51,1.09,s*9.59],...top,[x+1.51,1.09,s*9.59]];
    b.sweep(oak,frame,.125,32);
    b.sweep(linen,frame.map(([a,y,z])=>[a,y,z-s*.107]),.058,32);
    for(const a of [-1,0,1]){
      b.sweep(linen,[[x,2.727,s*9.58],arc(a*.766)],.045,3);
    }
    b.puff(linen,x,2.726,s*9.58,1.55,.053,.058,0,.33);
    b.puff(linen,x,1.912,s*9.58,.046,.86,.057,0,.26);
    b.puff(oak,x,1.012,s*9.57,1.857,.118,.276,0,.26,16);
    b.puff(linen,x,1.122,s*9.57,1.89,.067,.288,0,.26,16);
    for(const a of [-1,1]){
      // Pleats pinch together at a brass tieback.
      function drape(u,v){
        const fan=abs(v-.397),width=.27+1.36*fan;
        return [x+a*(1.64+(u-.62)*width-.23*v),.81+3.24*v+.081*cos(8*PI*u)*(1-v)**6,
          s*(9.23-.119*cos(u*8*PI)*(.4+fan)-.193*sin(v*PI*2)),.83+.147*cos(8*PI*u)];
      }
      b.patch(0xbf375d,24,9,drape,false);
      for(const y of [0,.39,.425,.98])b.sweep(gold,Array.from({length:21},(_,i)=>drape(i/20,y).slice(0,3)),.023,22,5);
      b.sweep(gold,[[x+a*1.514,2.13,s*9.01],[x+a*1.3,1.968,s*8.91],[x+a*1.33,1.752,s*8.935]],.019,7);
      b.puff(gold,x+a*1.33,1.705,s*8.934,.061,.116,.067);
      b.puff(oak,x+a*2.09,4.14,s*9.255,.133,.13,.13);
    }
    b.sweep(oak,[[x-2.08,4.14,s*9.255],[x+2.08,4.14,s*9.255]],.067,5);
  }
  for(const y of [.66,.791,4.459,4.603]){
    b.puff(y===.66||y===4.603?oak:linen,0,y,s*9.68,12,.082,.098,0,.12,24);
    b.puff(oak,s*11.711,y,0,.095,.083,10,0,.12,24);
  }
  for(const x of [-9,-3,3,9]){
    b.puff(oak,x,2.978,s*9.718,.748,.934,.079,0,.58,16);
    b.puff(gold,x,2.978,s*9.636,.674,.852,.068,0,.58,16);
    b.puff(0x388b87,x,2.978,s*9.563,.61,.79,.054,0,.57,16);
    b.puff(cream,x,2.964,s*9.462,.388,.333,.094,0,.85);
    for(const a of [-1,1]){
      b.puff(cream,x+a*.239,3.225,s*9.47,.116,.194,.067,a*.469);
      b.puff(ink,x+a*.151,2.989,s*9.361,.043,.078,.038);
    }
    b.puff(rose,x,2.89,s*9.347,.066,.043,.019);
    b.puff(rose,x,2.575,s*9.444,.31,.077,.088);
  }
  for(let j=-11;j<=11;j++){
    b.puff(0x9c5d64,j,.35,s*9.69,.04,.34,.04,0,.28,6);
    b.puff(0x9c5d64,s*11.695,.35,j*.84,.04,.34,.04,0,.28,6);
  }
}
function upholstery(b){
  // Patchwork duvet draped over the foot and sides of the mattress.
  const duvet=(u,v)=>{
    const a=(u-.5)*2,dip=.36*pow(abs(a),9)+.47*pow(v,12);
    return [-9.8+a*1.617,1.41-dip+.027*cos(11*a+.8*sin(v*9))+.033*cos(8*v),-8.06+v*2.583,1-.24*dip];
  };
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    b.patch([0xc44674,0xfe9199,0xffc495,0xf47c8b][(i+3*j)%4],5,4,(u,v)=>duvet((i+u)/6,(j+v)/5),false);
  }
  for(let i=0;i<=6;i++)b.sweep(cream,Array.from({length:12},(_,j)=>duvet(i/6,j/11).slice(0,3)),.013,14,4);
  for(let j=0;j<=5;j++)b.sweep(cream,Array.from({length:17},(_,i)=>duvet(i/16,j/5).slice(0,3)),.013,20,4);
  for(const a of [-1,1])b.puff(cream,-9.8+a*.716,1.34,-8.48,.65,.194,.4,a*.052,.57,18);
  for(let i=0;i<3;i++){
    const z=2.91+i*1.09;
    b.puff(0x339a94,-10.68,1.057,z,.317,.706,.595,0,.48,16);
    b.puff(0x60c5ae,-10.217,.605,z,.711,.225,.568,0,.48,16);
    b.puff(0x126266,-10.368,1.22,z,.061,.067,.067);
  }
  for(const a of [-1,1]){
    b.puff(0x258583,-10.193,.838,4+a*1.62,.79,.341,.192,0,.53,16);
    b.puff(a<0?gold:petal,-10.141,1.102,4+a*1.18,.24,.435,.395,.27,.58,16);
  }
  b.puff(0x693641,6.02,1.473,-8.888,2.666,.085,.707,0,.17,20);
  for(let i=0;i<4;i++){
    const x=4.1+i*1.28;
    b.puff(0x3d978c,x,.786,-8.295,.558,.596,.055,0,.19,18);
    b.puff(0x82cbb0,x,.786,-8.227,.482,.501,.038,0,.25,16);
    b.puff(gold,x+.318,1.057,-8.129,.064,.064,.081);
  }
  for(let i=0;i<3;i++){
    const x=6.95+.42*i;
    b.puff([cream,petal,0x6ebbb2][i],x,1.789,-8.89,.182,.24,.182,0,.58);
    b.puff(0x934a49,x,2.016,-8.89,.189,.052,.19,0,.55);
    b.puff(gold,x,2.08,-8.89,.051,.043,.05);
  }
  b.loft(rose,[[1.542,.244,.221,-8.9,5.52],[1.646,.36,.313,-8.9,5.52],[1.94,.316,.291,-8.9,5.52],[2.01,.226,.22,-8.9,5.52],[2.04,.003,.003,-8.9,5.52]]);
  b.sweep(plum,[[5.251,1.861,-8.9],[5.31,2.262,-8.9],[5.744,2.262,-8.9],[5.78,1.867,-8.9]],.04);
  b.sweep(rose,[[5.247,1.727,-8.9],[5.062,1.886,-8.9],[4.98,2.019,-8.9]],v=>.111-.055*v);
  for(const [x,z,dir] of [[-10.74,-3.6,1],[9.5,8.63,0]]){
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const t=(i-2.5)*.146;
      b.puff([rose,0x435498,0xf8b766,cream,0x398474][(i+j)%5],x+(dir?.18:t),.41+j*.74,z+(dir?t:-.18),dir?.171:.068,.225+.04*cos(i*7+j),dir?.068:.171,0,.18,8);
    }
  }
}
export function furnish(add){
  for(const s of [-1,1]){
    const wall=new Sculpt(true);windows(wall,s);wall.mesh(add);
  }
  const b=new Sculpt(true);upholstery(b);
  // Scalloped carpet, inset border and alternating floral medallions.
  for(const [radius,width,y,c] of [[3.59,.246,.044,plum],[3.52,.066,.048,gold],[3.29,.13,.052,cream],[2.86,.043,.055,rose]]){
    b.patch(c,160,1,(u,v)=>{
      const a=tau*u,r=radius-width*v+.055*cos(32*a);
      return [sin(a)*r,y,cos(a)*r];
    });
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    b.puff(i%2?cream:rose,sin(a)*3.034,.063,cos(a)*3.034,.103,.009,.102,0,1,8);
  }
  for(const x of [-4,4]){
    b.sweep(plum,[[x,4.92,0],[x,4.079,0]],.026,2);
    b.loft(0xffad64,[[3.539,.574,.574,0,x],[3.61,.553,.553,0,x],[4.07,.28,.28,0,x],[4.112,.019,.019,0,x]],([u,y,z,k],a)=>[u,y,z,k*(1+.12*cos(18*a))],54);
    b.puff(cream,x,3.527,0,.471,.088,.471);
  }
  b.mesh(add);
}
export function plaything(add,i){
  const b=new Sculpt();
  if(i===0){
    b.puff(rose,0,0,0,.317,.317,.317,0,1,20);
    for(let j=0;j<3;j++)for(let k=-3;k<=3;k++){
      const r=.318+j*.009,angle=j*PI/3,off=k*.041;
      const path=Array.from({length:21},(_,l)=>{
        const a=l*PI/10,h=Math.sqrt(r*r-off*off),x=h*cos(a);
        return [x*cos(angle)-off*sin(angle),x*sin(angle)+off*cos(angle),h*sin(a)];
      });
      b.sweep(k%2?0xfa5385:0xff86ac,path,.022,18,4);
    }
    b.sweep(petal,[[.156,0,-.295],[.35,-.108,-.1],[.383,-.289,-.12],[.294,-.411,-.153],[.404,-.466,-.23]],.021);
  }else if(i===1){
    b.loft(0x24acc7,[[-.336,.01,.01],[-.321,.165,.165],[-.283,.198,.198],[.007,.188,.188],[.081,.133,.133],[.14,.109,.109],[.146,.002,.002]]);
    b.loft(cream,[[-.234,.199,.199],[-.017,.194,.194]]);
    b.loft(gold,[[.087,.142,.142],[.16,.15,.15],[.17,.001,.001]]);
    b.flower(0,-.131,-.198,.092,0x35b2cf);
    b.sweep(rose,[[.153,-.26,-.235],[.246,.147,-.175],[.287,.255,-.157]],.021);
    b.sweep(rose,Array.from({length:17},(_,j)=>[.31+.114*sin(j*PI/8),.36-.116*cos(j*PI/8),-.15]),.022,20);
    for(const [x,y,r] of [[-.19,.293,.136],[.042,.459,.091],[-.244,.532,.046]]){
      b.puff(0x83e9ff,x,y,0,r,r,r);
      b.puff(white,x-.31*r,y+.42*r,-.82*r,.249*r,.18*r,.12*r);
    }
  }else if(i===2){
    const pillow=(u,v,side)=>{
      const x=u*2-1,y=v*2-1,t=(1-x*x)*(1-y*y);
      return [.424*x*(1+.14*y*y),.305*y*(1+.17*x*x),side*(.021+.205*Math.sqrt(Math.max(0,t))-.075*Math.exp(-24*(x*x+y*y)))];
    };
    for(const s of [-1,1]){
      b.patch(0xf69c47,16,14,(u,v)=>pillow(u,v,s),false);
      b.puff(rose,0,0,s*.166,.054,.054,.028);
      for(const vertical of [false,true]){
        const edge=Array.from({length:9},(_,j)=>vertical?pillow((s+1)/2,j/8,0):pillow(j/8,(s+1)/2,0));
        b.sweep(cream,edge,.026,9);
      }
    }
    b.flower(-.235,.116,-.171,.073);
  }else{
    b.loft(0x9871d6,[[-.225,.01,.005],[-.198,.18,.245],[-.126,.24,.338],[0,.246,.351],[.109,.212,.297,.046],[.185,.16,.238,.075],[.236,.01,.02,.128]],
      ([x,y,z,k])=>[x*(1+.74*z),y,z,k],24);
    for(const s of [-1,1]){
      b.puff(0x8959c2,s*.189,.173,.044,.14,.164,.066,-s*.44);
      b.puff(petal,s*.194,.183,-.007,.099,.123,.032,-s*.44);
      b.puff(ink,s*.088,.041,-.273,.038,.051,.034);
      b.puff(white,s*.088-.014,.061,-.302,.01,.014,.009);
      for(let j=0;j<2;j++)b.sweep(cream,[[s*.058,-.06,-.344],[s*.188,-.04-j*.044,-.356],[s*.267,.015-j*.127,-.32]],taper(.006),6,4);
      for(const z of [-.132,.153])b.puff(plum,s*.166,-.165,z,.083,.085,.085);
    }
    b.puff(rose,0,-.056,-.354,.063,.046,.053);
    b.sweep(petal,[[0,0,.313],[.168,.044,.452],[.358,.141,.425],[.423,.266,.358],[.352,.33,.292]],.021);
  }
  return b.mesh(add);
}

export function pawCoins(add,count){
  const b=new Sculpt();
  b.loft(0xce6114,[[-.036,.001,.001],[-.035,.183,.183],[-.022,.21,.21],[.022,.21,.21],[.035,.183,.183],[.036,.001,.001]],null,18);
  const stamp=(x,z,w,h,s)=>{
    const mid=b.xyz.length/3;
    b.xyz.push(x,.052*s,z);b.colors.push(1,.92,.63);
    for(let j=0;j<9;j++){
      const a=tau*j/9;
      b.xyz.push(x+sin(a)*w,.045*s,z+cos(a)*h);b.colors.push(1,.79,.33);
      b.index.push(mid,mid+1+j,mid+1+(j+1)%9);
    }
  };
  for(const s of [-1,1]){
    b.loft(0xffb22f,[[s*.034,.205,.205],[s*.045,.178,.178],[s*.036,.146,.146]],null,16);
    stamp(0,.045,.078,.058,s);
    for(let j=-1;j<=1;j++)stamp(j*.079,-.074+.019*Math.abs(j),.028,.038,s);
  }
  const source=b.mesh(o=>o);
  return add(new T.InstancedMesh(source.geometry,source.material,count));
}
export function contactShadow(add){
  const g=new T.RingGeometry(.001,.67,32,4).rotateX(-Math.PI/2);
  const colors=[];
  for(let i=0;i<g.attributes.position.count;i++){
    const p=new T.Vector3().fromBufferAttribute(g.attributes.position,i);
    colors.push(.11,.034,.11,.45*(1-p.length()/.67));
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const m=add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})));
  m.scale.z=.74;
  return m;
}
