import * as T from 'three';

export const crystalSkins=[
  ['ametista','Ametista','#7f20d9','#dfabff'],
  ['safira','Safira','#304ddc','#73f6ff'],
  ['rubi','Rubi','#cd256b','#ffb189'],
  ['jade','Jade','#127c80','#8dffce'],
  ['eclipse','Eclipse','#392560','#ffd568']
].map(([id,n,fur,fur2])=>({id:'crystal_'+id,n:'Crystal · '+n,kind:'crystal',fur,fur2,hat:0,outfit:0}));

export const crystalPrice=20000;
export function buyCrystal(state){
  if(state.d.crystal||state.sandbox||!(state.d.coins>=crystalPrice))return false;
  state.d.crystal=true;
  state.addCoins(-crystalPrice);
  state.touch();
  return true;
}

// Máscara bipartida, placas de ametista e asas recortadas do desenho da Jeny.
// Coordinates relative to the paw center, facing -Z. Shared by both render paths.
export function crystalClaws(){
  const pos=[],idx=[];
  const sides=7,steps=7;
  for(let finger=-1;finger<=1;finger++){
    const start=pos.length/3;
    for(let j=0;j<=steps;j++){
      const t=j/steps, radius=.024*(1-t*t)+.0006;
      const x=finger*(.047+.024*t),y=-.042-(finger?.123:.148)*t;
      const z=-.015-.115*t*t;
      for(let i=0;i<sides;i++){
        const a=2*Math.PI*i/sides;
        pos.push(x+radius*Math.cos(a),y-radius*t*Math.sin(a),z+radius*Math.sin(a));
        if(j<steps){
          const p=start+j*sides+i,q=start+j*sides+(i+1)%sides;
          idx.push(p,q,p+sides,q,q+sides,p+sides);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}
export function crystal(b,neck,tracked,gem,light,dark){
  const shadow=[42,21,71], white=[255,249,255],body=[0,0,0];
  function facet(x,y,z,w,h,d,color,part=0,pivot=body,angle=0){
    b.add(new T.OctahedronGeometry(1).scale(w,h,d).rotateZ(angle).translate(x,y,z),color,part,pivot);
  }
  function line(points,r,color,part=1,pivot=neck){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    b.add(new T.TubeGeometry(path,points.length*3,r,5),color,part,pivot,part===4?'tail':undefined);
  }
  b.rounded(.34,.47,.259,.074,0,.537,0,dark);
  b.rounded(.267,.4,.12,.044,0,.541,-.085,light);
  b.rounded(.476,.415,.383,.141,0,.969,0,gem,1,neck);
  for(const s of [-1,1]){
    const part=s<0?2:3,pivot=[s*.097,.34,0];
    b.rounded(.238,.376,.136,.057,s*.12,.969,-.154,s>0?white:light,1,neck);
    b.oval(.081,.085,.028,s*.112,.987,-.219,s>0?light:dark,1,neck);
    b.oval(.017,.016,.012,s*.101,.987,-.248,shadow,6,neck);
    b.oval(.008,.008,.006,s*.096,.992,-.259,white,6,neck);
    for(let i=0;i<3;i++){
      const y=1.183+i*.071;
      facet(s*(.146+i*.012),y,0,.112-i*.023,.122,.112,i===1?light:gem,1,neck,-s*.14);
      facet(s*(.249+i*.014),.846+i*.089,0,.085,.136,.083,i===1?dark:gem,1,neck,-s*(1.94-i*.54));
      facet(s*.144,.453+i*.077,-.099,.072,.081,.076,i===1?dark:gem,0,body,s*.58);
    }
    const wing=new T.Shape();
    wing.moveTo(0,0);wing.lineTo(s*.233,.121);wing.lineTo(s*.223,-.08);
    wing.quadraticCurveTo(s*.163,-.015,s*.127,-.128);
    wing.quadraticCurveTo(s*.072,-.072,0,-.149);wing.closePath();
    b.add(new T.ExtrudeGeometry(wing,{depth:.035,bevelEnabled:false}).translate(s*.135,.648,.081),dark,0,body);
    facet(s*.263,.682,.086,.025,.121,.028,gem,0,body,-s*1.08);
    b.rounded(.188,.35,.21,.049,s*.097,.208,0,gem,part,pivot);
    b.rounded(.213,.118,.285,.041,s*.109,.07,-.03,dark,part,pivot);
    for(let j=0;j<2;j++){
      facet(s*.103,.172+j*.121,-.098,.108,.114,.039,j?dark:light,part,pivot);
      facet(s*.196,.106+j*.129,0,.038,.074,.047,light,part,pivot,-s*.76);
      facet(s*.109+.044*(j?1:-1),.047,-.169,.027,.036,.043,light,part,pivot);
    }
    if(!tracked){
      b.oval(.086,.084,.079,s*.334,.469,-.085,gem);
      facet(s*.334,.494,-.155,.069,.048,.018,light);
      b.add(crystalClaws().translate(s*.334,.469,-.085),light,0,body);
    }
  }
  line([[0,1.149,-.186],[0,1.063,-.225],[0,.867,-.226],[0,.79,-.189]],.005,shadow);
  line([[-.061,.862,-.227],[0,.867,-.228],[.054,.847,-.228],[.081,.869,-.228],[.116,.842,-.226],[.164,.88,-.22],[.181,.926,-.217]],.006,shadow);
  facet(.111,.906,-.231,.016,.043,.009,light,1,neck);
  facet(.046,.662,-.157,.087,.1,.034,shadow);
  facet(.046,.662,-.186,.053,.067,.025,gem);
  facet(.046,.662,-.207,.023,.036,.012,white);
  const tail=[0,.4,.124];
  line([tail,[-.176,.323,.25],[-.32,.105,.31],[-.453,.163,.31],[-.449,.393,.26]],.065,gem,4,tail);
  b.add(new T.OctahedronGeometry(1).scale(.086,.145,.075).rotateZ(.36).translate(-.445,.413,.268),light,4,tail,'tail');
}
