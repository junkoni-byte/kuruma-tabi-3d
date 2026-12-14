# 取り込んだモデルを軽くする：使っていない画像（凹凸・つや）をはずし、修正画像（hi3d_fix.png）を元の色の画像に焼き込んで、1枚のJPEGにする
import json,struct,io,base64,sys,os
from PIL import Image
SP='/tmp/claude-0/s/092045056986/scratchpad/'
b=open(SP+'hi3d.glb','rb').read();L=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+L]);bin0=20+L;BL=struct.unpack('<I',b[bin0:bin0+4])[0];B=b[bin0+8:bin0+8+BL]
def bv(i):v=j['bufferViews'][i];o=v.get('byteOffset',0);return B[o:o+v['byteLength']]
col_src=j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
base=Image.open(io.BytesIO(bv(j['images'][col_src]['bufferView']))).convert('RGBA')
fx=Image.open('os.path.join(os.path.dirname(__file__),'hi3d_fix.png')').convert('RGBA')
if fx.size!=base.size:fx=fx.resize(base.size)
base.alpha_composite(fx);out=io.BytesIO();base.convert('RGB').save(out,'JPEG',quality=88,optimize=True,progressive=True);jpg=out.getvalue()
# 新しい GLB：形のデータ（最初の4つ）＋焼き込んだ画像1枚
keep=[0,1,2,3];nb=bytearray();views=[]
for i in keep:
    d=bv(i);v=dict(j['bufferViews'][i]);v['byteOffset']=len(nb);nb+=d;views.append(v)
    while len(nb)%4:nb+=b'\0'
views.append({'buffer':0,'byteOffset':len(nb),'byteLength':len(jpg)});nb+=jpg
while len(nb)%4:nb+=b'\0'
j['bufferViews']=views;j['buffers']=[{'byteLength':len(nb)}]
j['images']=[{'bufferView':4,'mimeType':'image/jpeg'}];j['textures']=[{'sampler':0,'source':0}]
m=j['materials'][0];m.pop('normalTexture',None);m['pbrMetallicRoughness']={'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.76}
for a in j['accessors']:assert a['bufferView'] in keep
js=json.dumps(j,separators=(',',':')).encode();
while len(js)%4:js+=b' '
glb=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(nb))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(nb),0x004E4942)+bytes(nb)
open('/home/user/kuruma3d/mh/hi3d_data.txt','w').write(base64.b64encode(glb).decode())
print('jpg',len(jpg),'glb',len(glb),'b64',len(glb)*4//3)
