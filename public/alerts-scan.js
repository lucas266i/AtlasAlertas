// Collect the current, public API coverage without archiving personal dossiers.
const BATCH_SIZE=3;
const PAGE_SIZE=50;
const MAX_PAGE=150;
const errorText=x=>String(x?.message||x||'Sin respuesta');
export function snapshotFromBatches(batches,{total=null,planned=1,capped=false,done=false}={}){
 const items=new Map();
 let scanned=0,successful=0,failed=0,checkedAt=null,pagesOk=0,pagesRequested=0,dea=null;
 const errors=[];
 for(const b of [...batches.values()].sort((a,z)=>a.start-z.start)){
  if(b.error){failed++;errors.push(b.error);continue}
  const d=b.data, f=d.state?.fbi||{};
  if(d.checkedAt&&(!checkedAt||d.checkedAt>checkedAt))checkedAt=d.checkedAt;
  scanned+=Number(f.scanned)||0;
  pagesOk+=Number(f.pagesOk)||0;
  pagesRequested+=Number(f.pagesRequested)||0;
  if(f.state==='ok')successful++;
  else {failed++;errors.push(...(Array.isArray(f.errors)?f.errors:['Lote parcial']));}
  if(b.start===1)dea=d.state?.dea||null;
  for(const row of d.items||[]){
   if(!row||!row.id||!row.url)continue;
   // Keep only the current scan and deduplicate per official identifier.
   const previous=items.get(row.id);
   if(!previous||String(previous.checkedAt||'')<=String(d.checkedAt||''))items.set(row.id,{...row,checkedAt:d.checkedAt||null});
  }
 }
 const allChecked=done&&batches.size===planned&&failed===0&&total!==null&&!capped;
 const some=successful>0||scanned>0||pagesOk>0;
 const fbiState=!some?(done?'error':'loading'):allChecked?'ok':'partial';
 return {
  items:[...items.values()],
  state:{fbi:{state:fbiState,total,scanned,pagesOk,pagesRequested,errors},dea:dea||{state:done?'error':'loading'},interpol:{state:'external'}},
  checkedAt,coverage:{done,planned,completed:batches.size,successful,failed,capped,complete:allChecked}
 };
}
export async function scanAlerts(query,onProgress=()=>{},{concurrency=2,maxPage=MAX_PAGE}={}){
 const batches=new Map();
 let total=null,planned=1,capped=false;
 const publish=done=>{const snap=snapshotFromBatches(batches,{total,planned,capped,done});onProgress(snap);return snap};
 const run=async (start,end,includeDEA)=>{
  try{
   const data=await query(start,{end,includeDEA});
   if(!data||!Array.isArray(data.items)||!data.state||!data.state.fbi)throw Error('Respuesta inválida');
   batches.set(start,{start,data});return data;
  }catch(e){batches.set(start,{start,error:errorText(e)});return null}
 };
 const first=await run(1,3,true);
 const reported=first?.state?.fbi?.total;
 if(reported!==null&&reported!==undefined&&Number.isInteger(Number(reported))&&Number(reported)>=0)total=Number(reported);
 let pages=total===null?3:Math.max(1,Math.ceil(total/PAGE_SIZE));
 capped=pages>maxPage;pages=Math.min(pages,maxPage);
 const rest=[];
 for(let start=1+BATCH_SIZE;start<=pages;start+=BATCH_SIZE)rest.push({start,end:Math.min(start+BATCH_SIZE-1,pages)});
 planned=1+rest.length;
 publish(false);
 let cursor=0;
 const workers=Array.from({length:Math.min(Math.max(1,concurrency),rest.length)},async()=>{
  while(cursor<rest.length){
   const {start,end}=rest[cursor++];
   await run(start,end,false);
   publish(false);
  }
 });
 await Promise.all(workers);
 return publish(true);
}
