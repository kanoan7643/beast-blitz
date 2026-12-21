import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const dir = fileURLToPath(new URL('.', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
export function server() {
  return createServer(async (req,res)=>{
    try {
      const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
      if (!/^(?:[a-z-]+\.(?:html|css|js)|(?:assets|vendor)\/[\w.-]+)$/.test(name)) throw new Error();
      const body = await readFile(path.join(dir,name));
      res.writeHead(200,{'Content-Type':mime[path.extname(name)] || 'application/octet-stream','Cache-Control':'no-store'});
      res.end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT) || 4178;
  server().listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
}
