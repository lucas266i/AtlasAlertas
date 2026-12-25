import http from 'node:http';
import {createReadStream,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import alerts from './api/alerts.js';
import news from './api/news.js';
const root=resolve('public'), mimes={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/api/alerts')return alerts(req,res);if(path==='/api/news')return news(req,res);
  const file=resolve(root,'.'+(path==='/'?'/index.html':path));
  if(!file.startsWith(root+'/')||!existsSync(file)||!statSync(file).isFile()){res.statusCode=404;return res.end('No encontrado')}
  res.setHeader('Content-Type',mimes[extname(file)]||'application/octet-stream');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');createReadStream(file).pipe(res)
}).listen(process.env.PORT||4173,()=>console.log('AtlasAlertas: http://localhost:'+(process.env.PORT||4173)));
