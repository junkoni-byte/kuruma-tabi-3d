"""Run with Python Playwright and Chromium. Optionally save review images in a directory."""
import base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import statistics
import sys
from threading import Thread

from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parents[1] / 'web'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, url, output):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    # Keep the actual game loaders and animation code, draw only the character.
    html = (WEB / 'index.html').read_text(encoding='utf8')
    assert '\ntick();' in html
    page.route(url, lambda r: r.fulfill(content_type='text/html', body=html.replace('\ntick();', '\n')))
    page.goto(url)
    page.wait_for_function('window.__ready && window.G?.ch?.ai', timeout=60000)
    timings = page.evaluate("""() => {
      const times=[];
      for(let i=0;i<6;i++){
        const start=performance.now();
        G.rebuildChar();
        times.push(performance.now()-start);
      }
      return times;
    }""")
    print(f'Median rebuild time (6 runs): {statistics.median(timings):.1f} ms')
    page.evaluate("""() => {
      const T=G.THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,10);
      const r=new T.WebGLRenderer({antialias:true});
      r.setSize(480,480);
      scene.background=new T.Color(0x9aacba);
      scene.add(new T.HemisphereLight(0xffffff,0xffeeee,1.85));
      const key=new T.DirectionalLight(0xfffafa,2);
      key.position.set(2,4,3);scene.add(key);
      const initial={...G.SV.cfg};
      window.capture=async ([cfg,angle,pose,closed])=>{
        G.SV.cfg={...initial,...cfg};
        G.rebuildChar();
        const ch=G.ch;
        if(!ch.ai || !ch.ai.geometry.attributes.portrait)throw Error('Missing character');
        if(cfg.aiOutfit && !ch.aiWear?.length)throw Error('Missing fitted outfit');
        if(cfg.aiTop && !ch.aiLayers.length)throw Error('Missing cloth');
        if(cfg.aiShoe && !ch.aiX.length)throw Error('Missing shoes');
        const {skinWeight,position}=ch.ai.geometry.attributes;
        for(let i=0;i<position.count;i++){
          const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i);
          if(!Number.isFinite(sum)||Math.abs(sum-1)>1e-5)throw Error('Unnormalized weights');
        }
        scene.add(ch.root);ch.root.position.set(0,0,0);ch.root.rotation.set(0,0,0);
        ch.hh.scale.setScalar(ch.hhS);
        if(pose)for(let i=0;i<40;i++)G.animChar(ch,.016,{mode:pose,v:1.2});
        ch.blink=closed?-1:1;__AIM.blink(ch);
        if(cfg.aiOutfit)await Promise.all(ch.aiWear.map(async m=>{
          const map=m.material.map;
          const deadline=performance.now()+10000;
          if(map)while(!map.image?.naturalWidth&&performance.now()<deadline)await new Promise(res=>setTimeout(res,20));
          if(map&&!map.image?.naturalWidth)throw Error("Outfit texture timeout");
        }));
        const s=ch.p.H,y=s*(pose ? .5 : .885);
        cam.zoom=1/(s*(pose ? .56 : .1));cam.updateProjectionMatrix();
        cam.position.set(Math.sin(angle)*2,y,Math.cos(angle)*2);cam.lookAt(0,y,0);
        r.render(scene,cam);
        if(!r.info.render.triangles)throw Error('Empty render');
        return r.domElement.toDataURL().split(',')[1];
      };
    }""")
    cases = {
        'front': [{}, 0, None, False],
        'blink': [{}, 0, None, True],
        'smile': [dict(aiExp='smile', aiFaceW=-1, aiChin=-1), .3, None, False],
        'profile': [dict(aiChin=1, aiHead=1, aiFaceW=1), 1.1, None, False],
        'colors': [dict(aiSkin='#975436', aiHairC='#161321', aiIris='#37965a'), .28, None, False],
        'walk': [dict(aiTop='tee', aiBtm='long', aiShoe='boots'), .45, 'walk', False],
        'seat': [dict(aiTop='long', aiBtm='long', aiShoe='sneaker'), -.7, 'sit', False],
        'casual': [dict(aiOutfit='casual'), .45, 'walk', False],
    }
    images = {}
    for name, args in cases.items():
        images[name] = base64.b64decode(page.evaluate('args=>capture(args)', args))
        if output:
            output.mkdir(exist_ok=True, parents=True)
            (output / f'{name}.png').write_bytes(images[name])
    assert images['front'] != images['blink']
    assert not errors, errors
    print('Passed', ', '.join(cases))


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(WEB))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                         args=['--enable-unsafe-swiftshader'])
            check(browser.new_page(), f'http://127.0.0.1:{server.server_port}/',
                  Path(sys.argv[1]) if len(sys.argv) > 1 else None)
            browser.close()
        server.shutdown()
