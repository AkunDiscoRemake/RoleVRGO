import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {costumeMesh} from './costumeMesh.js';
export const welli={id:'wellidev',n:'🛹 WelliDev',free:true,fur:'#fbfdff',fur2:'#405fa7',eyes:'#4940c4'};
const white=[251,253,255],blue=[57,84,164],denim=[38,53,117],ink=[22,18,49],jacket=[56,56,66],iris=[73,62,196],red=[181,49,71];
export function skatePaw(left){
 const g=new T.SphereGeometry(.091,16,12),v=g.attributes.position,cols=[];
 for(let i=0;i<v.count;i++){
  const x=v.getX(i)*(left?1:-1),y=v.getY(i);
  cols.push(...(x>.026+y*.56||Math.hypot(x+.016,y+.066)<.031?white:[17,16,25]));
 }
 g.setAttribute('color',new T.BufferAttribute(new Uint8Array(cols),3,true));return g;
}
export function welliCat(b,neck,tracked){
 const {add,oval,loft,sweep,tuft,cord}=costumeMesh(b,neck);
 const box=(c,x,y,z,w,h,d,r,p=0)=>add(new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z),c,p);
 loft(white,[[.351,.153,.117],[.472,.155,.128],[.68,.155,.113],[.77,.1,.08]]);
 loft((x,y,z)=>Math.abs(x)<.083&&z<0?white:jacket,[[.339,.205,.149],[.455,.174,.152],[.58,.17,.143],[.701,.202,.144],[.746,.151,.111]],0,undefined,32,(a,j)=>j===0?-.012*Math.sin(a):0);
 oval(white,0,.773,0,.098,.082,.085);
 box(white,0,1,0,.49,.404,.362,.123,1);
 for(const s of [-1,1]){
  const x=.096*s,p=s<0?2:3,pivot=[x,.34,0];
  loft(denim,[[.05,.103,.127,x],[.097,.108,.135,x],[.263,.086,.103,x],[.357,.09,.103,x]],p,pivot,16);
  oval(s>0?white:blue,x,.045,-.028,.098,.052,.129,p,0,pivot,14);
  for(let j=-1;j<=1;j++)oval(s>0?white:blue,x+.047*j,.033,-.134,.034,.033,.042,p,0,pivot);
  if(!tracked){
   const g=skatePaw(s>0).translate(s*.33,.536,-.105),c=g.attributes.color;
   let i=0;add(g,()=>{const k=i++;return [c.getX(k)*255,c.getY(k)*255,c.getZ(k)*255];});
  }
  sweep(s>0?[white,blue,blue,blue]:[white,white,white,white],[[s*.144,1.121,0,.087,.069],[s*.17,1.188,0,.088,.061],[s*(s>0?.247:.196),1.297,0,.04,.037],[s*(s>0?.315:.208),1.402,0,.002,.003]],1,12);
  if(s<0)sweep(blue,[[-.175,1.171,-.063,.048,.008],[-.196,1.247,-.05,.029,.009],[-.206,1.362,-.014,.002,.003]]);
  tuft(white,[[s*.179,.972,0],[s*.274,.986,0],[s*.363,1.079,0]],.071);
  tuft(blue,[[s*.16,.909,0],[s*.226,.886,0],[s*.316,.826,.004]],.055);
  tuft(white,[[s*.174,.905,-.01],[s*.205,.866,-.042],[s*.282,.806,-.04]],.037);
  oval(ink,x,1.034,-.174,.069,.098,.021,1);
  oval(white,x,1.034,-.181,.065,.094,.021,1);
  oval(iris,x-.016,1.031,-.2,.041,.078,.015,1);
  oval(white,x-.013,.987,-.214,.023,.012,.005,1);
  oval(white,x-.029,1.07,-.214,.008,.011,.005,1);
  oval(iris,s*.177,.956,-.169,.038,.008,.009,1,-s*.14);
  cord(ink,[[0,.923,-.184],[s*.061,.897,-.181],[s*.108,.898,-.178],[s*.134,.92,-.174]],.005);
  sweep(jacket,[[s*.143,.694,0,.057,.073],[s*.202,.658,0,.056,.076],[s*.214,.584,0,.039,.048]],0);
 }
 oval(blue,.023,1.143,-.174,.022,.018,.008,1);
 oval(denim,-.013,1.139,-.174,.012,.012,.008,1);
 add(new T.ConeGeometry(.013,.028,5).rotateZ(Math.PI).translate(-.084,.886,-.18),white,1);
 // Lettering on the shirt, viewed from -Z.
 const letters=['2010000111212202','000201201122','021020221101','00201012','200002221101'];
 for(let j=0;j<letters.length;j++){
  const str=letters[j];
  const point=i=>new T.Vector3(.067-.029*j-.011*Number(str[i]),.594-.022*Number(str[i+1]),-.156);
  for(let i=2;i<str.length;i+=2)add(new T.TubeGeometry(new T.LineCurve3(point(i-2),point(i)),1,.0027,5),red);
 }
 cord(red,[[.05,.537,-.155],[-.055,.541,-.155]],.0025,0);
 // Deck, trucks and four wheels.
 function deck(g,c,x,y,z){add(g.translate(x,y,z).rotateZ(.84).translate(0,.572,.192),c);}
 deck(new RoundedBoxGeometry(.166,.908,.132,3,.064).scale(1,1,.25),jacket,0,0,0);
 deck(new RoundedBoxGeometry(.152,.898,.126,2,.061).scale(1,1,.095),denim,0,0,.021);
 for(const s of [-1,1]){
  deck(new T.CylinderGeometry(.013,.013,.195,8).rotateZ(Math.PI/2),ink,0,s*.306,.054);
  for(const k of [-1,1])deck(new T.CylinderGeometry(.038,.038,.037,12).rotateZ(Math.PI/2),white,k*.092,s*.306,.054);
 }
 sweep([white,white,white,white,blue,blue,blue],[[0,.396,.114,.037,.042],[-.173,.263,.239,.05,.049],[-.308,.224,.252,.062,.065],[-.414,.253,.21,.069,.069],[-.445,.349,.174,.069,.071],[-.428,.447,.142,.061,.063],[-.496,.516,.135,.003,.003]],4,12);
 tuft(blue,[[-.436,.394,.15],[-.398,.462,.146],[-.357,.498,.126]],.043,4);
}
