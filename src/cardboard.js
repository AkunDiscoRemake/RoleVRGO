import * as T from 'three';

// Physical pixels, with a small central gap and black outer margins.
export function lensLayout(width,height){
  const w=Math.max(1,Math.floor(Math.min(width*.445,height*.94)));
  const h=Math.max(1,Math.floor(w*.9)),gap=Math.max(2,Math.round(w*.022));
  const left=Math.floor((width-2*w-gap)/2);
  return {w,h,left,right:width-left-w,y:Math.floor((height-h)/2)};
}
const previous=new T.Color(),viewport=new T.Vector4(),scissor=new T.Vector4();
let optics;
function makeLens(){
  // A single reusable eye buffer. Bow the grid, keeping the UVs intact.
  const target=new T.WebGLRenderTarget(1,1);
  const grid=new T.PlaneGeometry(2,2,24,24),p=grid.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),k=1.09/(1+.09*(x*x+y*y));
    p.setXY(i,x*k,y*k);
  }
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z=1;
  const mat=new T.MeshBasicMaterial({map:target.texture,depthTest:false,depthWrite:false,toneMapped:false});
  scene.add(new T.Mesh(grid,mat));
  return {target,grid,mat,scene,camera};
}
export function releaseCardboard(){
  if(!optics)return;
  optics.target.dispose();optics.grid.dispose();optics.mat.dispose();optics=null;
}
export function drawCardboard(renderer,scene,camera,stereo){
  const {width,height}=renderer.domElement;
  const {w,h,left,right,y}=lensLayout(width,height);
  const ratio=renderer.getPixelRatio();
  if(camera.aspect!==w/h||camera.fov!==86){
    camera.aspect=w/h;camera.fov=86;camera.updateProjectionMatrix();
  }
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  stereo.aspect=1;stereo.update(camera);
  const lens=optics||(optics=makeLens());
  lens.target.setSize(w,h);
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),test=renderer.getScissorTest();
  renderer.getClearColor(previous);renderer.getViewport(viewport);renderer.getScissor(scissor);
  try{
    renderer.setRenderTarget(null);renderer.setScissorTest(false);
    renderer.setClearColor(0,1);renderer.clear();
    for(const eye of [stereo.cameraL,stereo.cameraR]){
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      renderer.setRenderTarget(lens.target);
      renderer.setClearColor(previous,alpha);
      renderer.render(scene,eye);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0,1);
      const x=(eye===stereo.cameraL?left:right)/ratio;
      renderer.setScissorTest(true);
      renderer.setScissor(x,y/ratio,w/ratio,h/ratio);
      renderer.setViewport(x,y/ratio,w/ratio,h/ratio);
      renderer.render(lens.scene,lens.camera);
    }
  }finally{
    renderer.setClearColor(previous,alpha);
    renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(test);
    renderer.setRenderTarget(old);
  }
}
