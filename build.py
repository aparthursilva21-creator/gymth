from pathlib import Path
import json,subprocess,hashlib
root=Path(__file__).resolve().parent
files=sorted(p for p in [*root.glob('*.js'),*root.glob('*.css'),root/'icon.svg',root/'manifest.webmanifest',root/'index.html',*root.glob('media/*')] if p.name!='sw.js')
for p in files:
 if p.suffix=='.js':subprocess.run(['node','--check',p],check=True)
for icon in json.loads((root/'manifest.webmanifest').read_text())['icons']:assert (root/icon['src']).exists()
digest=hashlib.sha256(b''.join(p.read_bytes() for p in files)).hexdigest()[:14]
(root/'sw.js').write_text('const CACHE="gymth-v8-'+digest+'", FILES='+json.dumps(['./']+[str(p.relative_to(root)) for p in files],indent=2)+""";
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('gymth-v')&&k!==CACHE)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(CACHE)
 return await c.match(e.request,{ignoreSearch:true})||fetch(e.request)
 })())
})
""")
print(digest,len(files))
