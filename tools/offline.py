"""Inline the demo, worker and both Wasm modules for local file use."""
import base64
import json
from pathlib import Path

web=Path('docs')
def read(name):
    return (web/name).read_text()
def encode(name):
    return base64.b64encode((web/name).read_bytes()).decode('ascii')

worker=read('worker.js').replace("importScripts('kernels.js');",read('kernels.js'))
bins={k:encode(k+'.wasm') for k in ('simd','scalar')}
worker=worker.replace("await (await fetch(name + '.wasm')).arrayBuffer()",
                      "Uint8Array.from(atob("+json.dumps(bins)+"[name]),c=>c.charCodeAt(0))")
js=read('app.js').replace("new Worker('worker.js')",
    "new Worker(URL.createObjectURL(new Blob(["+json.dumps(worker)+"],{type:'text/javascript'})))")
js=js.replace("'sunset.webm'","'data:video/webm;base64,"+encode('sunset.webm')+"'")
css=read('style.css').replace('poster.jpg','data:image/jpeg;base64,'+encode('poster.jpg'))
page=read('index.html').replace('logo.svg','data:image/svg+xml;base64,'+encode('logo.svg'))
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
page=page.replace('<script src="app.js"></script>','<script>'+js+'</script>')
if any(x in page for x in ["fetch(name", "new Worker('worker.js')", "importScripts(", "'sunset.webm'", "poster.jpg"]):
    raise RuntimeError('An external dependency remains in the offline bundle')
Path('build').mkdir(exist_ok=True)
Path('build/FrameForge.html').write_text(page)
