import * as T from 'three';

// Capacete, viseira, orelhas e pingentes seguem o pivô da cabeça.
// Os dois pés e a cauda usam as articulações do avatar.
export function astronaut(b,neck,tracked){
  const white=[255,245,243],metal=[177,180,210],ink=[29,33,62],red=[255,101,108],gold=[255,181,89];
  const body=[0,0,0];
  const tube=(points,r,c,part=0,pivot=body,weight)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    b.add(new T.TubeGeometry(curve,Math.max(6,points.length*2),r,6,false),c,part,pivot,weight);
  };
  function star(x,y,z,r,part=0){
    const outline=new T.Shape();
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4,k=r*(i%2?.45:1);
      outline[i?'lineTo':'moveTo'](k*Math.sin(a),k*Math.cos(a)*1.18);
    }
    outline.closePath();
    b.add(new T.ExtrudeGeometry(outline,{depth:.012,bevelEnabled:false}).translate(x,y,z),gold,part,part?neck:body);
  }
  b.rounded(.36,.489,.31,.098,0,.536,0,white);
  b.rounded(.327,.38,.169,.06,0,.557,.196,metal);
  b.rounded(.31,.33,.145,.055,0,.577,.225,white);
  b.rounded(.33,.046,.148,.016,0,.62,.226,red);
  b.rounded(.465,.426,.404,.147,0,.977,-.009,white,1,neck);
  b.rounded(.414,.362,.189,.086,0,.957,-.14,metal,1,neck);
  b.rounded(.394,.338,.185,.087,0,.957,-.154,ink,1,neck);
  b.oval(.05,.009,.005,-.105,1.086,-.243,white,1,neck,-.27);
  b.oval(.009,.009,.006,-.045,1.098,-.246,white,1,neck);
  for(const s of [-1,1]){
    const pivot=[s*.092,.34,0],part=s<0?2:3;
    b.rounded(.178,.31,.218,.056,s*.092,.264,0,white,part,pivot);
    b.rounded(.183,.038,.22,.014,s*.092,.275,0,red,part,pivot);
    b.rounded(.192,.16,.235,.047,s*.094,.137,-.005,white,part,pivot);
    b.rounded(.197,.038,.24,.017,s*.094,.16,-.005,red,part,pivot);
    b.rounded(.204,.122,.294,.043,s*.103,.066,-.039,gold,part,pivot);
    b.rounded(.17,.05,.26,.018,s*.1,.024,-.04,[207,126,62],part,pivot);
    b.oval(.049,.1,.092,s*.219,.949,-.007,red,1,neck);
    b.oval(.038,.084,.083,s*.244,.949,-.007,white,1,neck);
    const ear=new T.ConeGeometry(.125,.302,6);
    ear.rotateZ(-s*.99);ear.translate(s*.263,1.103,0);
    b.add(ear,white,1,neck);
    const cuff=new T.CylinderGeometry(.052,.076,.05,6);
    cuff.rotateZ(-s*.99);cuff.translate(s*.288,1.12,0);
    b.add(cuff,red,1,neck);
    tube([[s*.37,1.165,0],[s*.389,1.111,-.014],[s*.391,1.065,-.016]],.005,ink,1,neck);
    star(s*.391,1.036,-.019,.033,1);
    b.oval(.042,.008,.009,s*.066,.974,-.25,white,6,neck,-s*.09);
    tube([[0,.861,-.246],[s*.023,.849,-.247],[s*.046,.855,-.244],[s*.054,.865,-.24]],.006,metal,1,neck);
    b.rounded(.04,.124,.095,.019,s*.177,.638,-.037,red);
    tube([[s*.156,.63,.15],[s*.214,.53,0],[s*.203,.448,-.102],[s*.093,.487,-.18]],.019,metal);
    if(!tracked)b.oval(.072,.078,.072,s*.343,.55,-.085,white);
  }
  star(.078,.653,-.173,.047);
  b.rounded(.222,.16,.092,.038,0,.485,-.165,metal);
  b.rounded(.207,.13,.095,.036,0,.479,-.18,white);
  for(let i=-1;i<=1;i++)b.oval(.015,.015,.012,i*.048,.552,-.206,red);
  star(0,.472,-.236,.046);
  const tail=[0,.4,.124];
  tube([tail,[.196,.192,.257],[.34,.171,.308],[.394,.295,.328],[.344,.505,.309]],.043,white,4,tail,'tail');
  b.add(new T.SphereGeometry(.048,8,6).translate(.344,.505,.309),white,4,tail,'tail');
  b.add(new T.CylinderGeometry(.046,.046,.043,8).rotateZ(.32).translate(.37,.414,.318),red,4,tail,'tail');
}
