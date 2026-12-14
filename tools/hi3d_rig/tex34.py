import sys;sys.path.insert(0,'.')
import numpy as np,json
from PIL import Image
import ortho
SP='/tmp/claude-0/s/092045056986/scratchpad/'
base=Image.open(SP+'tri_img1.jpg').convert('RGBA');fx=Image.open('/home/user/kuruma3d/mh/hi3d_fix.png').convert('RGBA');base.alpha_composite(fx);img=np.asarray(base.convert('RGB'))
d=json.load(open(sys.argv[1]));P=np.array(d['p']).reshape(-1,3);I=np.array(d['i']).reshape(-1,3)
ortho.I=I;a=np.radians(float(sys.argv[2]));R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);ortho.P=P@R.T
ortho.UV=np.load(SP+'triUV.npy')
out=ortho.render(img,0,1,2,1,-.08,.08,.80,.94,W_=800)
Image.fromarray(out).save(sys.argv[3])
