import * as T from 'three';
export function costumeMesh(b,neck){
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
  return {base,tail,add,oval,loft,cord,sweep,tuft,tone};
}
