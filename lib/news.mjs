import {CATEGORIES,clean,fetchTimed} from './core.mjs';
const terms={
 drugs:['"drug trafficking" OR narcotics','narcotráfico OR drogas','trafic de drogue','tráfico de drogas'],
 extortion:['extortion OR blackmail','extorsión','extorsion','extorsão'],
 terrorism:['terrorism OR counterterrorism','terrorismo','terrorisme','terrorismo'],
 fraud:['fraud OR corruption','fraude OR corrupción','fraude OR corruption','fraude OR corrupção'],
 laundering:['"money laundering"','"lavado de activos" OR "lavado de dinero"','"blanchiment d’argent"','"lavagem de dinheiro"'],
 trafficking:['"human trafficking"','"trata de personas"','"traite des êtres humains"','"tráfico de pessoas"'],
 violence:['"violent crime" OR homicide','homicidio OR "delitos violentos"','homicide OR criminalité','homicídio OR criminalidade'],
 cyber:['cybercrime OR ransomware','ciberdelito OR cibercrimen','cybercriminalité','cibercrime'],
 organized:['"organized crime"','"crimen organizado"','"crime organisé"','"crime organizado"'],
 other:['"wanted fugitive"','"persona buscada" OR fugitivo','fugitif recherché','fugitivo procurado']
};
const locales=[['en-US','US','US:en','Inglés'],['es-419','CO','CO:es-419','Español'],['fr','FR','FR:fr','Francés'],['pt-BR','BR','BR:pt-419','Portugués']];
function httpUrl(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
function domainOf(v){try{return new URL(v).hostname.toLowerCase().replace(/^www\./,'')}catch{return ''}}
function unescape(s){return String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")}
function xmlField(block,tag){return unescape(block.match(new RegExp('<'+tag+'(?: [^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','i'))?.[1]||'')}
export function parseRSS(xml,category,edition){
 if(!/<rss\b|<channel\b/i.test(xml))throw Error('No se recibió RSS');
 return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].flatMap(([,item])=>{
  const url=httpUrl(xmlField(item,'link'));const sourceUrl=httpUrl(unescape(item.match(/<source\b[^>]*\burl="([^"]+)"/i)?.[1]));
  const date=Date.parse(xmlField(item,'pubDate'));const domain=domainOf(sourceUrl);
  if(!url||!domain||!Number.isFinite(date))return [];
  return [{url,domain,source:clean(xmlField(item,'source'),100)||domain,sourceUrl,category,date:new Date(date).toISOString(),edition,sourceCountry:null,provider:'Google News RSS'}];
 });
}
async function gdelt(category){
 const q=terms[category][0], params=new URLSearchParams({query:q,mode:'ArtList',format:'json',maxrecords:'250',timespan:'3d',sort:'DateDesc'});
 const d=await (await fetchTimed('https://api.gdeltproject.org/api/v2/doc/doc?'+params,9000)).json();
 if(!Array.isArray(d.articles))throw Error('GDELT sin formato disponible');
 return d.articles.flatMap(a=>{const url=httpUrl(a.url),domain=domainOf(url);if(!url||!domain)return [];const m=String(a.seendate||'').match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);const date=m?`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`:null;return [{url,domain,source:domain,sourceUrl:'https://'+domain,category,date,edition:clean(a.language,50),sourceCountry:clean(a.sourcecountry,80),provider:'GDELT'}]});
}
export async function getNews(category){
 if(!Object.hasOwn(terms,category))throw Error('Categoría no válida');
 const results=await Promise.allSettled([
   gdelt(category),...locales.map(async([hl,gl,ceid,label],i)=>{
      const params=new URLSearchParams({q:terms[category][i]+' when:3d',hl,gl,ceid});
      const xml=await (await fetchTimed('https://news.google.com/rss/search?'+params,10000)).text();
      return parseRSS(xml,category,label);
   })
 ]);
 const rows=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 const items=[...new Map(rows.map(x=>[x.url,x])).values()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,500);
 const domains=new Set(items.map(x=>x.domain));
 return {items,distinctSources:domains.size,checkedAt:new Date().toISOString(),sources:results.map((r,i)=>({name:i===0?'GDELT':locales[i-1][3]+' (RSS)',state:r.status==='fulfilled'?'ok':'error',count:r.status==='fulfilled'?r.value.length:0})),category};
}
