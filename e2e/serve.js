// Petit serveur statique pour l'export web (repli sur index.html, comme EAS Hosting).
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||'dist'),port=+process.argv[3]||8081;
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.ico':'image/x-icon','.json':'application/json','.ttf':'font/ttf','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=path.join(root,p);
if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){f=path.join(root,'index.html')}
r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(port);
