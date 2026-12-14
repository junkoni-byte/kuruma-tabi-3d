import sys;sys.path.insert(0,'.')
import numpy as np
from PIL import Image,ImageDraw
import ortho
SP='/tmp/claude-0/s/092045056986/scratchpad/'
img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB'))
P0=ortho.P.copy();ang=float(sys.argv[1]) if len(sys.argv)>1 else 50
a=np.radians(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
ortho.P=P0@R.T
out,zb,tb=ortho.render(img,0,1,2,1,-.09,.11,.78,.96,W_=800,ret=True)
mark=np.load(sys.argv[2]) if len(sys.argv)>2 else None
im=Image.fromarray(out)
if mark is not None:
    o=out.copy();m=np.isin(tb,np.where(mark)[0]);o[m]=(o[m]*.4+np.array([255,0,0])*.6).astype(np.uint8);im=Image.fromarray(np.hstack([out,o]))
im.save(sys.argv[3] if len(sys.argv)>3 else '../ai/v34.png')
