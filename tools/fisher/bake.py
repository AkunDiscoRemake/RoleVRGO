import json,numpy as np,io
from pathlib import Path
from PIL import Image
base=Path(__file__).parent
doc=json.loads((base/'Novo Projeto 3.gltf').read_bytes())
buf=(base/'Novo Projeto 3.bin').read_bytes()
def view(i):
 v=doc['bufferViews'][i];o=v.get('byteOffset',0)
 return buf[o:o+v['byteLength']]
def attr(i):
 a=doc['accessors'][i]
 return np.frombuffer(view(a['bufferView']),{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
def walk(i,m):
 n=doc['nodes'][i]
 t=np.eye(4)
 if 'matrix' in n:t=np.array(n['matrix']).reshape(4,4).T
 else:
  x,y,z,w=n.get('rotation',[0,0,0,1])
  t[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*n.get('scale',[1,1,1])
  t[:3,3]=n.get('translation',[0,0,0])
 m=m@t
 for k in n.get('children',[]):yield from walk(k,m)
 if 'mesh' in n:
  for p in doc['meshes'][n['mesh']]['primitives']:
   a=p['attributes']; pos=attr(a['POSITION'])@m[:3,:3].T+m[:3,3]
   yield n['mesh'],m,p,pos
pieces=list(walk(doc['scenes'][0]['nodes'][0],np.eye(4)))
# Gera os buffers de vértices do avatar. As imagens são copiadas bit a bit.
import struct
target=base.parent.parent/'assets'
for i,img in enumerate(doc['images']):
 (target/f'fisher-{i}.png').write_bytes(view(img['bufferView']))
floor=min(p[:,1].min() for _,_,_,p in pieces)
scale=1.33/(max(p[:,1].max() for _,_,_,p in pieces)-floor)
out=bytearray()
for i,m,p,pos in pieces:
 a=p['attributes']
 mat=doc['materials'][p['material']]['pbrMetallicRoughness']
 part=1 if i==8 or 29<=i<=51 or i>=67 else 4 if 52<=i<=54 else 2 if i in [17,21,23,28] else 3 if i in [16,19,20,22,24,26] else 0
 xyz=(pos-[ -.16,floor,0])*scale
 normal=attr(a['NORMAL'])@np.linalg.inv(m[:3,:3])
 normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-9)
 uv=np.full((len(pos),2),.75)
 if 'baseColorTexture' in mat:
  layer=mat['baseColorTexture']['index']
  uv=(attr(a['TEXCOORD_0'])*.992+.004+[layer%2,layer//2])*.5
 color=np.array(mat.get('baseColorFactor',[1,1,1])[:3])
 color=np.where(color<=.0031308,12.92*color,1.055*color**(1/2.4)-.055)
 idx=attr(p['indices']).reshape(-1,3)
 if np.linalg.det(m[:3,:3])<0:idx=idx[:,::-1]
 assert idx.max()<len(pos)
 out+=struct.pack('<HHBBBB',len(pos),idx.size,5 if i in [55,56] else part,*np.rint(255*color).astype(int))
 out+=np.hstack((xyz,normal,uv)).astype('<f4').tobytes()+idx.astype('<u2').tobytes()
assert len(pieces)==73
(target/'fisher.bin').write_bytes(out)
