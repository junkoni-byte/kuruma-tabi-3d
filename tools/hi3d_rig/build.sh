set -e
cd /tmp/claude-0/s/092045056986/scratchpad/rig
python3 -I rig.py | tail -4
python3 -I smooth.py
python3 -I drop.py
python3 -I - <<'PY'
import json
r=json.load(open('hi3d_rig.json'));r['cutT']=r.pop('drop')
r['col']=[[0.44,0.115,0.057,0.02],[0.515,0.104,0.076,0.013],[0.66,0.075,0.07,0.01],[0.75,0.082,0.08,0.03],[0.83,0.032,0.04,0.0]]
json.dump(r,open('hi3d_rig.json','w'))
PY
python3 -I export.py | tail -1
cp hi3d_rig.json /home/user/kuruma3d/mh/
python3 -I mask.py >/dev/null
REG0=1 python3 -I reg.py >/dev/null
python3 -I fix.py
rm -f /home/user/kuruma3d/mh/hi3d_reg0.png.keep
python3 -I skull.py
cp hi3d_rig.json /home/user/kuruma3d/mh/
python3 -I reg.py | grep -v "^\[\|^ " || true
mv /home/user/kuruma3d/mh/hi3d_reg0.png /tmp/claude-0/s/092045056986/scratchpad/rig/reg0.png
