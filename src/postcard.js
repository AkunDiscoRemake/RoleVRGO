import * as T from 'three';

// Ilustração de fundo gerada uma vez por mudança de proporção.
export function postcard(aspect) {
  const sheet=document.createElement('canvas');
  sheet.width=Math.min(1600,Math.round(1024*aspect)); sheet.height=Math.min(1200,Math.round(sheet.width/aspect));
  const g=sheet.getContext('2d'), W=sheet.width,H=sheet.height;
  const sky=g.createLinearGradient(0,0,0,H);
  ['#6363ea','#b788f3','#ffb7cb','#ffe4b2','#f973a0'].forEach((c,i)=>sky.addColorStop(i/4,c));
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  const unit=H/900;g.scale(unit,unit);
  const w=W/unit;
  function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
  function pill(x,y,l,h,r,c){
    g.fillStyle=c;g.beginPath();g.moveTo(x+r,y);
    g.arcTo(x+l,y,x+l,y+h,r);g.arcTo(x+l,y+h,x,y+h,r);
    g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+l,y,r);g.fill();
  }
  for(let i=0;i<88;i++){
    const x=(i*347.2)%w,y=30+(i*73.2)%555;
    disc(x,y,1+i%3,'#ffffff99');
    if(i%5===0){pill(x-2,y-10,4,20,2,'#ffedae');pill(x-8,y-2,16,4,2,'#ffedae');}
  }
  for(let i=0;i<9;i++){
    const x=i*w/8-70,y=130+Math.sin(i*8)*75+(i%2)*208;
    g.save();g.translate(x,y);g.scale(.65+i%3*.25,.65+i%3*.25);
    pill(-100,0,244,48,24,'#ffcee2');pill(-113,-8,258,44,22,'#fff1e8');
    for(const [dx,r] of [[-58,39],[0,59],[67,33]])disc(dx,0,r,'#fff1e8');
    pill(64,57,110,9,4,'#ffe5efaa');g.restore();
  }
  for(let j=0;j<2;j++)for(let i=0;i<w/130+2;i++){
    const x=i*130-80+j*68,y=530+100*Math.sin(i*38.72)+j*141;
    pill(x,y,182,560,85,j?'#a271dc':'#e299d5');
    pill(x+25,y+56,16,76,8,j?'#b782e9':'#efaada');
  }
  for(let i=0;i<w/240+2;i++){
    const x=i*240-80,y=660+106*Math.sin(i*4.44);
    pill(x-14,y,28,390,14,'#713f98');
    for(const [dx,dy,r] of [[-66,13,54],[70,2,58],[0,-28,80]]){
      disc(x+dx,y+dy,r,'#e95499');disc(x+dx,y+dy-14,r,'#ff80ac');
      disc(x+dx-r*.32,y+dy-r*.64,10,'#ffbac4');
    }
  }
  for(let i=0;i<w/90+1;i++)disc(i*90,895+Math.sin(i)*22,86,'#5641ad');
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.NoColorSpace;
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;return tex;
}
