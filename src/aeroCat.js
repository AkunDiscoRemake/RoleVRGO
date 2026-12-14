import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {costumeMesh} from './costumeMesh.js';

const snow=[240,255,255],ice=[156,252,249],blue=[28,68,219],ink=[20,37,119],
 aqua=[0,224,239],lime=[12,242,143],leaf=[0,149,122],sky=[99,176,255];
function plate(points,z){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 shape.closePath();
 return new T.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:false}).translate(0,0,z);
}
export function aeroPaw(left){
 const parts=[];
 function bead(c,x,y,z,w,h,d){
  const g=new T.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z);
  const colors=new Uint8Array(g.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)colors.set(c,i);
  g.setAttribute('color',new T.BufferAttribute(colors,3,true));parts.push(g);
 }
 const pad=left?blue:leaf;
 bead(left?snow:ice,0,0,0,.092,.091,.086);
 bead(pad,0,-.02,-.077,.046,.034,.016);
 for(let i=-1;i<=1;i++)bead(pad,i*.04,.033-.011*Math.abs(i),-.073,.015,.021,.012);
 bead(snow,.014,-.011,-.093,.009,.005,.003);
 return mergeGeometries(parts);
}
export function aeroCat(b,neck,tracked){
 const {add,oval,loft,sweep,cord}=costumeMesh(b,neck);
 function pearl(x,y,z,r,c,p=0){
  oval(c,x,y,z,r,r,r,p);
  oval(snow,x+r*.32,y+r*.42,z-r*.82,r*.24,r*.14,r*.08,p,.52);
 }
 function note(x,y,z,p){
  cord(blue,[[x+.023,y,z],[x+.023,y+.053,z],[x-.023,y+.061,z],[x-.023,y+.008,z]],.006,p);
  for(const s of [-1,1])oval(blue,x+s*.023+.009,y+(s<0?.008:0),z,.016,.011,.007,p);
 }
 loft((x,y)=>y<.42?lime:x>0?ice:[65,235,187],[[.316,.18,.14],[.36,.204,.16],[.56,.17,.144],[.69,.2,.148],[.76,.12,.11]],0,undefined,22);
 loft(blue,[[.354,.209,.168],[.364,.213,.17],[.399,.209,.168],[.406,.201,.164]],0,undefined,26);
 oval(ice,0,.748,0,.105,.077,.089);
 oval(snow,0,.38,-.162,.114,.029,.013);
 for(let i=-2;i<=2;i++)oval(i===0?blue:sky,i*.035,.38,-.176,.011,.01,.004);
 note(-.07,.467,-.157,0);
 pearl(.081,.552,-.146,.051,aqua);
 pearl(-.083,.62,-.142,.044,blue);
 pearl(.127,.61,-.122,.02,snow);
 for(const s of [-1,1]){
  const x=s*.101,p=s<0?2:3,pivot=[x,.34,0];
  loft((u,y)=>y<.21+.05*Math.sin(32*u)?(s>0?sky:lime):(s>0?aqua:ice),
   [[.073,.098,.117,x],[.18,.099,.113,x],[.27,.095,.109,x],[.36,.092,.1,x]],p,pivot,20);
  oval(snow,x,.06,-.034,.104,.064,.143,p,0,pivot,14);
  for(let j=-1;j<=1;j++)oval(snow,x+j*.052,.05,-.147,.041,.044,.048,p,0,pivot);
  sweep(s>0?snow:lime,[[s*.13,.691,0,.051,.055],[s*.194,.666,0,.076,.076],[s*.245,.582,-.012,.043,.052]],0);
  if(!tracked){
   const g=aeroPaw(s>0).translate(s*.35,.49,-.123),c=g.attributes.color;
   let k=0;add(g,()=>{let i=k++;return [c.getX(i)*255,c.getY(i)*255,c.getZ(i)*255];});
  }
  for(const j of [0,1]){
   const xx=s*(j?.052:.066),y=j?.671:.728;
   oval(ink,xx,y,-.171,.046,j?.042:.079, .022,0,-s*.7);
   oval(j?blue:sky,xx,y,-.19,.032,j?.03:.064,.012,0,-s*.7);
   oval(ice,xx+s*.012,y+.013,-.201,.008,.013,.004);
  }
 }
 oval(ink,0,.704,-.201,.017,.052,.013);
 loft((x,y)=>x<-.02?[187,255,222]:snow,[[.769,.162,.113],[.79,.236,.17],[.855,.28,.2],[1.055,.279,.201],[1.124,.255,.184],[1.164,.181,.133],[1.17,.085,.065]],1,neck,24);
 for(const s of [-1,1]){
  sweep(s>0?snow:ice,[[s*.15,1.11,0,.103,.09],[s*.209,1.206,0,.074,.062],[s*.284,1.342,0,.004,.004]],1);
  sweep(blue,[[s*.161,1.15,-.076,.061,.014],[s*.217,1.22,-.057,.033,.009],[s*.268,1.312,-.015,.002,.003]],1);
  for(const j of [0,1])sweep(j?ice:snow,[[s*.216,.879,0,.084,.087],[s*.284,.87,0,.053,.06],[s*.378,.865+(j?-.073:.076),0,.002,.003]],1);
 }
 add(plate([[.055,.939],[.131,1.077],[.205,.939]],-.212),blue,1);
 cord(snow,Array.from({length:22},(_,i)=>[.13+(.002+i*.0013)*Math.cos(i*.59),.986+(.002+i*.0013)*Math.sin(i*.59),-.22]),.004,1,22);
 cord(leaf,[[.169,.891,-.17],[.11,.862,-.193],[.05,.861,-.207],[.008,.887,-.21]],.006,1);
 const disc=new T.TorusGeometry(.11,.035,10,48).translate(-.119,1.014,-.206);
 add(disc,(x,y)=>{const f=.5+.5*Math.cos(6*Math.atan2(y-1.014,x+.119));return [38+148*f,73+180*f,161+94*f];},1);
 oval(snow,-.119,1.014,-.224,.093,.108,.023,1);
 oval(lime,-.119,1.014,-.245,.027,.077,.012,1);
 oval(snow,-.111,1.047,-.257,.009,.019,.004,1);
 sweep(ink,[[-.179,1.152,-.04,.038,.042],[-.205,1.171,-.13,.036,.047],[-.221,1.188,-.245,.029,.043]],1);
 const cursor=[[-.089,1.199],[-.31,1.319],[-.266,1.073],[-.222,1.136],[-.183,1.09],[-.149,1.12],[-.19,1.166]];
 add(plate(cursor,-.253),ink,1);
 add(plate(cursor.map(([x,y])=>[-.219+(x+.219)*.79,1.185+(y-1.185)*.79]),-.264),snow,1);
 sweep([ice,snow,snow,snow,ice,sky],[[0,.398,.103,.042,.043],[-.18,.246,.2,.046,.045],[-.355,.216,.185,.045,.045],[-.476,.267,.154,.045,.045],[-.517,.38,.122,.045,.045],[-.497,.473,.108,.046,.048]],4,12);
 oval(aqua,-.495,.48,.1,.111,.103,.055,4);
 oval(ice,-.495,.48,.059,.092,.084,.03,4);
 note(-.495,.451,.026,4);
}
