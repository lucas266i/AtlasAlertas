import {getNews} from '../lib/news.mjs';
import {CATEGORIES} from '../lib/core.mjs';
export default async function handler(req,res){
 if(req.method!=='GET'){res.statusCode=405;return res.end('Method not allowed')}
 const category=new URL(req.url,'https://atlas.invalid').searchParams.get('category')||'drugs';
 if(!Object.hasOwn(CATEGORIES,category)){res.statusCode=400;return res.end('Invalid category')}
 try{const data=await getNews(category);res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=600, stale-while-revalidate=120');res.end(JSON.stringify(data))}catch{res.statusCode=502;res.end(JSON.stringify({error:'Noticias temporalmente no disponibles'}))}
}
