"""Replay a fixed route with Playwright. Optional argument: another checkout's web directory.

Measures CPU update work, matrix traversal and grass selection. No GPU rendering,
browser layout or independent animation callbacks are included in the timings.
"""
from functools import partial
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import sys
from threading import Thread

from playwright.sync_api import sync_playwright

from check_character import Handler, WEB


def measure(page, url, web):
    errors = []
    pending = set()
    page.on('request', lambda req: pending.add(req))
    page.on('requestfinished', lambda req: pending.discard(req))
    page.on('requestfailed', lambda req: pending.discard(req))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    html = (web / 'index.html').read_text(encoding='utf8')
    for src, dst in [('\ntick();', '\nwindow.runFrame=tick;'),
                     ('requestAnimationFrame(tick);', ''), ('let dt=Math.min(.05,elapsed);', 'let dt=1/60;')]:
        assert html.count(src) == 1, src
        html = html.replace(src, dst)
    page.route(url, lambda route: route.fulfill(body=html, content_type='text/html'))
    page.add_init_script('let seed=12345; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
    page.goto(url)
    page.wait_for_function('window.__ready && window.G?.ch?.ai && window.__real', timeout=60000)
    page.wait_for_load_state('networkidle')
    data = page.evaluate("""() => {
      const {scene,cam,THREE:T,CAR,W}=G;
      const frustum=new T.Frustum(),vp=new T.Matrix4(),tiles=[];
      const grass=scene.children.find(m=>m.isMesh&&m.geometry.isInstancedBufferGeometry&&m.geometry.attributes.off);
      scene.traverse(m=>{if(m.isMesh&&m.material===(G.grassMat||G.terrain.material))tiles.push(m)});
      if(!grass||!tiles.length)throw Error('Missing grass or terrain');
      const total=tiles.reduce((n,t)=>n+t.geometry.index.count/3,0);
      if(total!==G.TN*G.TN*2)throw Error('Incomplete terrain');
      G.openCreator();__dbg.setMode('drive');G.paused=false;G.lock=false;
      __plus.S.qAuto=false;__plus.S.quality='high';__plus.applyQuality();
      const clock=performance.now.bind(performance);
      let now=clock();
      performance.now=()=>now;
      G.hooks.render=()=>{
        grass.userData.cull?.();
        scene.updateMatrixWorld();
      };
      function batch(){
        const start=clock();
        for(let i=0;i<60;i++){now+=1000/60;runFrame()}
        return (clock()-start)/60;
      }
      const result={};
      for(const name of ['park','drive','walk']){
        if(name==='walk'){CAR.vx=0;G.exitCar()}
        __dbg.K.KeyW=name!=='park';
        batch();
        const times=[],terrain=[],blades=[];
        for(let i=0;i<9;i++){
          times.push(batch());
          cam.updateMatrixWorld();
          frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
          terrain.push(tiles.reduce((n,t)=>n+(frustum.intersectsObject(t)?t.geometry.index.count/3:0),0));
          blades.push(grass.geometry.instanceCount);
        }
        if(G.mode!==(name==='walk'?'walk':'drive'))throw Error('Unexpected mode');
        const median=a=>a.sort((a,b)=>a-b)[4];
        result[name]={ms:+median(times).toFixed(3),terrain:median(terrain),blades:median(blades),
                      position:[CAR.x,CAR.z,W.x,W.z]};
      }
      return result;
    }""")
    # Driving can start asynchronous car/prop loads. Let outstanding responses finish.
    for _ in range(100):
        page.wait_for_timeout(50)
        if not pending:
            break
    assert not errors, errors
    return data


if __name__ == '__main__':
    web = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else WEB
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(web))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                         args=['--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport={'width': 844, 'height': 390})
            print(json.dumps(measure(page, f'http://127.0.0.1:{server.server_port}/', web)))
            browser.close()
        server.shutdown()
