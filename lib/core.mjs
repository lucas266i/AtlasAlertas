import {readFileSync} from 'node:fs';
const countryDictionary=JSON.parse(readFileSync(new URL('./countries.json',import.meta.url),'utf8'));
const en=new Intl.DisplayNames(['en'],{type:'region'});
const es=new Intl.DisplayNames(['es'],{type:'region'});
export const CATEGORIES={
 drugs:'Narcotráfico y drogas',extortion:'Extorsión',terrorism:'Terrorismo',fraud:'Fraude y corrupción',laundering:'Lavado de activos',
 trafficking:'Trata de personas',violence:'Delitos violentos',cyber:'Ciberdelitos',organized:'Crimen organizado',other:'Otros motivos'
};
const rules=[
 ['drugs',/\b(drugs?|narcotics?|cocaine|heroin|methamphetamine|fentanyl|controlled substances?|drug trafficking|narcotrafic\w*|cannabis|marijuana)\b/i],
 ['extortion',/\b(extortion|blackmail|extortionate|extorsi[oó]n)\b/i],
 ['terrorism',/\b(terroris\w*|terrorist\w*|support of terrorism)\b/i],
 ['fraud',/\b(fraud\w*|embezzlement|bribery|corruption|swindl\w*)\b/i],
 ['laundering',/\b(money laundering|lavado de activos)\b/i],
 ['trafficking',/\b(human trafficking|sex trafficking|forced labor|trafficking in persons)\b/i],
 ['violence',/\b(murder\w*|homicide\w*|assault\w*|manslaughter|kidnapping|violent crime|robbery)\b/i],
 ['cyber',/\b(cyber\w*|computer intrusion|hacking|ransomware|computer fraud)\b/i],
 ['organized',/\b(racketeering|criminal enterprise|organized crime|criminal organization|gang\b)\b/i]
];
const normalized=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim().replace(/\s+/g,' ');
const lookup=new Map();
for(const [code,v] of Object.entries(countryDictionary)){for(const x of [code,v.name,v.official,en.of(code),es.of(code)])lookup.set(normalized(x),code)}
for(const [key,code] of Object.entries({'american':'US','united states of america':'US','u s citizen':'US','u s':'US','usa':'US','mexican':'MX','colombian':'CO','venezuelan':'VE','cuban':'CU','dominican':'DO','guatemalan':'GT','peruvian':'PE','ecuadorian':'EC','brazilian':'BR','argentine':'AR','argentinian':'AR','chinese':'CN','russian':'RU','ukrainian':'UA','iranian':'IR','iraqi':'IQ','syrian':'SY','pakistani':'PK','afghan':'AF','british':'GB','canadian':'CA','nigerian':'NG','indian':'IN','filipino':'PH','vietnamese':'VN','korean':'KR','north korean':'KP','south korean':'KR','egyptian':'EG','jordanian':'JO','lebanese':'LB','saudi arabian':'SA','somali':'SO','haitian':'HT','honduran':'HN','salvadoran':'SV','nicaraguan':'NI','chilean':'CL','bolivian':'BO','panamanian':'PA','jamaican':'JM','italian':'IT','german':'DE','french':'FR','spanish':'ES','dutch':'NL','turkish':'TR','polish':'PL','romanian':'RO','australian':'AU','israeli':'IL','south african':'ZA','moroccan':'MA'}))lookup.set(key,code);
export const countryName=code=>code?es.of(code):'No publicada';
export function parseNationality(v){const key=normalized(v);return lookup.get(key)||null}
export function clean(v,max=180){return typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&#039;|&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,max):''}
export function categoryList(v){return rules.filter(([,re])=>re.test(v)).map(([key])=>key).concat([]).filter(Boolean)}
export const safeURL=(value,domains)=>{try{const u=new URL(value);return u.protocol==='https:'&&domains.some(d=>u.hostname===d||u.hostname.endsWith('.'+d))?u.href:null}catch{return null}};
function birthAges(x) {
 const now=new Date(),year=now.getUTCFullYear(),month=now.getUTCMonth()+1,day=now.getUTCDate();
 const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
 const calculate=(y,mo,d)=>{
   if(!Number.isInteger(y)||mo<1||mo>12||d<1||d>31)return [];
   const check=new Date(Date.UTC(y,mo-1,d));if(check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)return [];
   return [year-y-((month<mo||(month===mo&&day<d))?1:0)];
 };
 return (Array.isArray(x.dates_of_birth_used)?x.dates_of_birth_used:[]).flatMap(value=>{
   const text=String(value).trim();
   const iso=text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T|$)/);
   if(iso)return calculate(Number(iso[1]),Number(iso[2]),Number(iso[3]));
   const english=text.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/);
   if(english)return calculate(Number(english[3]),months.indexOf(english[1].slice(0,3).toLowerCase())+1,Number(english[2]));
   if(/^\d{4}$/.test(text)){const age=year-Number(text);return [age-1,age]}
   return [];
 });
}
function safeAge(x){
 const a=Number(x.age_min),b=Number(x.age_max);
 if(x.age_min!=null&&Number.isInteger(a)&&a>=18&&a<=120)return {value:x.age_max!=null&&Number.isInteger(b)&&b>=a&&b<=120&&b!==a?`${a}–${b}`:String(a),basis:'published'};
 const ages=birthAges(x);if(!ages.length||ages.some(n=>n<18||n>120))return {value:null,basis:null};
 const lo=Math.min(...ages),hi=Math.max(...ages);return {value:lo===hi?String(lo):`${lo}–${hi}`,basis:'calculated'};
}
export function normalizeFBI(x){
 const scopes=(Array.isArray(x.subjects)?x.subjects:[]).filter(s=>typeof s==='string');
 const classification=String(x.poster_classification||'').toLowerCase();
 const status=String(x.status||'').toLowerCase();
 const subjectText=scopes.join(' ');
 const text=[subjectText,clean(x.description,2000),clean(x.caution,5000)].join(' ');
 if(!['default','ten'].includes(classification)||x.person_classification!=='Main'||!['na','wanted','active','fugitive'].includes(status))return null;
 if(/missing|unidentified|seeking information|victim|kidnappings and missing/i.test(subjectText))return null;
 if(!/\b(wanted|fugitive|warrant|unlawful flight)\b/i.test(text))return null;
 const name=clean(x.title,150);
 if(!name||/unknown|unidentified|seeking information|assistance|missing person|no name given|\b(group|workers|hackers|members|organization|organisation|team|network|fugitives)\b|\bAPT\s*\d+/i.test(name))return null;
 const url=safeURL(x.url,['fbi.gov']);if(!url)return null;
 if((x.age_min!=null&&Number(x.age_min)<18)||(x.age_max!=null&&Number(x.age_max)<18)||birthAges(x).some(n=>n<18))return null;
 const cats=categoryList(text);
 const nationalities=(Array.isArray(x.nationality)?x.nationality:[x.nationality]).map(v=>({label:clean(v,80),code:parseNationality(v)})).filter(x=>x.label);
 // No processing of coordinates, possible locations, street addresses, exact birth dates,
 // attack details, movement or unverified identities. The original official poster is linked.
 return {id:'fbi:'+String(x.uid||url),agency:'FBI',name,photo:safeURL(x.images?.[0]?.thumb||x.images?.[0]?.large,['fbi.gov']),age:safeAge(x).value,ageBasis:safeAge(x).basis,aliases:(Array.isArray(x.aliases)?x.aliases:[]).map(a=>clean(a,90)).filter(Boolean).slice(0,12),nationalities,issuer:'US',categories:cats.length?cats:['other'],url,issueType:classification==='ten'?'Lista de los diez más buscados':'Ficha oficial de persona buscada',modified:x.modified||null};
}
export function normalizeDEA(html){
 const blocks=String(html).split(/<div class="teaser-content teaser">/i).slice(1);
 return blocks.flatMap(block=>{
   const m=block.match(/<h3 class="teaser__heading">\s*<a href="(\/fugitives\/[^"?#]+)">([\s\S]*?)<\/a>/i);
   const category=clean(block.match(/<div class="teaser__category">([\s\S]*?)<\/div>/i)?.[1]);
   if(!m||!/fugitive/i.test(category))return [];
   const detail=clean(block.match(/<div class="teaser__text[^"]*">([\s\S]*?)<\/div>/i)?.[1],1600);
   const name=clean(m[2],150);const url=safeURL('https://www.dea.gov'+m[1],['dea.gov']);
   if(!name||!url||/captured|deceased/i.test(detail))return [];
   const image=block.match(/<img[^>]*\bsrc="([^"]+)"/i)?.[1];
   const photo=safeURL(image?.startsWith('/')?'https://www.dea.gov'+image:image,['dea.gov']);
   const cats=categoryList(detail);
   return [{id:'dea:'+m[1],agency:'DEA',name,url,photo,age:null,aliases:[],nationalities:[],issuer:'US',issueType:'Lista pública de fugitivos DEA',categories:cats.length?cats:['other'],modified:null}];
 });
}
export const DEA_DIRECTORY='https://www.dea.gov/fugitives/all';
export function deaDirectoryPage(html){
 const summary=clean(String(html).match(/<div class="l-view__summary(?:\s[^"]*)?">([\s\S]*?)<\/div>/i)?.[1],200);
 const match=summary.match(/([\d,]+)\s+Results?\s*-\s*Showing\s+([\d,]+)\s+to\s+([\d,]+)/i);
 const numeric=value=>Number(String(value).replace(/,/g,''));
 const total=match?numeric(match[1]):null, first=match?numeric(match[2]):null, last=match?numeric(match[3]):null;
 const items=normalizeDEA(html);
 return {items,total,first,last};
}
export async function fetchTimed(url,timeout=12000){const r=await fetch(url,{signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'AtlasAlertas/1.0 public-information dashboard','Accept':'application/json,text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8'}});if(!r.ok)throw Error('HTTP '+r.status);return r}
export async function getAlerts(start=1,{end=start+2,includeDEA=true}={}){
 const pages=Array.from({length:end-start+1},(_,i)=>start+i);const state={fbi:{state:'error',total:null,scanned:0,pagesOk:0,pagesRequested:pages.length},dea:{state:includeDEA?'error':'not_requested'},interpol:{state:'external'}};
 const results=await Promise.allSettled([...pages.map(async page=>{
   const d=await (await fetchTimed('https://api.fbi.gov/wanted/v1/list?page='+page+'&pageSize=50')).json();
   if(!Array.isArray(d.items))throw Error('Formato inesperado');
   return d;
 }), ...(includeDEA?[(async()=>deaDirectoryPage(await (await fetchTimed(DEA_DIRECTORY)).text()))()]:[])]);
 let raw=[],dea=[];
 const errors=[];
 for(let i=0;i<pages.length;i++){if(results[i].status==='fulfilled'){const d=results[i].value;raw.push(...d.items);state.fbi.total=d.total??state.fbi.total;state.fbi.scanned+=d.items.length;state.fbi.pagesOk++}else errors.push(String(results[i].reason?.message||'Sin respuesta'))}
 state.fbi.state=errors.length===0?'ok':state.fbi.pagesOk?'partial':'error';
 state.fbi.errors=errors;
 if(includeDEA){const result=results[pages.length];if(result.status==='fulfilled'){const {items,total,first,last}=result.value;dea=items;state.dea.state=dea.length&&total!==null&&first===1&&last>=total?'ok':'partial';state.dea.scanned=dea.length;state.dea.total=total}else state.dea.error=String(result.reason?.message||'Sin respuesta')}
 const all=[...raw.map(normalizeFBI).filter(Boolean),...dea];
 const items=[...new Map(all.map(x=>[x.id,x])).values()];
 return {items,state,checkedAt:new Date().toISOString(),batch:{start,end,next:state.fbi.total&&((end)*50<state.fbi.total)?end+1:null}};
}
