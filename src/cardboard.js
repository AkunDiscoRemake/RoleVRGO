import * as T from 'three';

// Cardboard em tela plana. Dimensionamento em pixels físicos, inclusive com
// resolução dinâmica. O WebXR nativo continua usando as projeções do headset.
export function squareEyes(width,height){
  const half=Math.floor(width/2);
  const size=Math.max(1,Math.floor(Math.min(half,height)*.9));
  const left=Math.floor((half-size)/2);
  return {size,left,right:width-left-size,y:Math.floor((height-size)/2)};
}
const previous=new T.Color(),viewport=new T.Vector4(),scissor=new T.Vector4();
export function drawCardboard(renderer,scene,camera,stereo){
  const {width,height}=renderer.domElement;
  const {size,left,right,y}=squareEyes(width,height);
  const ratio=renderer.getPixelRatio();
  if(camera.aspect!==1||camera.fov!==86){
    camera.aspect=1;camera.fov=86;camera.updateProjectionMatrix();
  }
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  stereo.aspect=1;stereo.update(camera);
  const alpha=renderer.getClearAlpha(),test=renderer.getScissorTest();
  renderer.getClearColor(previous);renderer.getViewport(viewport);renderer.getScissor(scissor);
  renderer.setScissorTest(false);
  renderer.setClearColor(0x000000,1);renderer.clear();
  renderer.setClearColor(previous,alpha);
  renderer.setScissorTest(true);
  try{
    for(const eye of [stereo.cameraL,stereo.cameraR]){
      const x=(eye===stereo.cameraL?left:right)/ratio;
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      renderer.setScissor(x,y/ratio,size/ratio,size/ratio);
      renderer.setViewport(x,y/ratio,size/ratio,size/ratio);
      renderer.render(scene,eye);
    }
  }finally{
    renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(test);
  }
}
