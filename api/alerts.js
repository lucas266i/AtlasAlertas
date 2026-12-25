import {getAlerts} from '../lib/core.mjs';
export default async function handler(req,res){
 if(req.method!=='GET'){res.statusCode=405;return res.end('Method not allowed')}
 const params=new URL(req.url,'https://atlas.invalid').searchParams;
 const n=Number(params.get('page')||1);
 const end=Number(params.get('end')||Math.min(n+2,150));
 const includeDEA=params.get('dea')!=='0';
 if(!Number.isInteger(n)||n<1||n>150||!Number.isInteger(end)||end<n||end>Math.min(n+2,150)){res.statusCode=400;return res.end('Invalid page')}
 try{const result=await getAlerts(n,{end,includeDEA});res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=120');res.end(JSON.stringify(result))}catch{res.statusCode=502;res.end(JSON.stringify({error:'No se pudo consultar a los organismos'}))}
}
