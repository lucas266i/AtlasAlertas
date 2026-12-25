import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scanAlerts} from '../public/alerts-scan.js';
const fake=(id,extra={})=>({id,agency:'FBI',name:'Persona ficticia '+id,url:'https://www.fbi.gov/wanted/example/'+id,...extra});
function batch(start,end,total,items,{state='ok',dea={state:'not_requested'},scanned=(end-start+1)*50}={}){
 return {items,checkedAt:'2026-12-25T17:00:00Z',state:{fbi:{state,total,scanned,pagesOk:state==='ok'?end-start+1:0,pagesRequested:end-start+1,errors:state==='ok'?[]:['error simulado']},dea},batch:{start,end}};
}
test('carga automáticamente todos los lotes, preserva fuente y deduplica identificadores',async()=>{
 const calls=[],progress=[];
 const result=await scanAlerts(async(start,{end,includeDEA})=>{
  calls.push([start,end,includeDEA]);
  return batch(start,end,351,[fake('repetido'),fake('lote-'+start)],{dea:includeDEA?{state:'error',error:'HTTP 403'}:{state:'not_requested'},scanned:Math.min((end-start+1)*50,351-(start-1)*50)});
 },p=>progress.push(p));
 assert.deepEqual(calls,[[1,3,true],[4,6,false],[7,8,false]]);
 assert.equal(result.items.length,4);
 assert.equal(result.coverage.complete,true);
 assert.equal(result.state.fbi.scanned,351);
 assert.equal(result.state.dea.error,'HTTP 403');
 assert.ok(result.items.every(x=>x.url.startsWith('https://www.fbi.gov/')&&x.checkedAt));
 assert.ok(progress.every((x,i)=>i===0||x.items.length>=progress[i-1].items.length));
});
test('un fallo de lote no borra los demás resultados; informa cobertura parcial',async()=>{
 const result=await scanAlerts(async(start,{end})=>{
  if(start===4)throw Error('fallo simulado');
  return batch(start,end,351,[fake('lote-'+start)]);
 });
 assert.equal(result.coverage.complete,false);
 assert.equal(result.coverage.failed,1);
 assert.deepEqual(result.items.map(x=>x.id),['lote-1','lote-7']);
 assert.equal(result.state.fbi.state,'partial');
});
test('una nueva consulta reemplaza fichas que ya no publica la fuente',async()=>{
 const prior=await scanAlerts(async()=>batch(1,3,5,[fake('anterior'),fake('vigente')],{scanned:5}));
 const fresh=await scanAlerts(async()=>batch(1,3,4,[fake('vigente')],{scanned:4}));
 assert.equal(prior.items.length,2);
 assert.deepEqual(fresh.items.map(x=>x.id),['vigente']);
});
test('el límite máximo de páginas no se presenta como cobertura completa',async()=>{
 const result=await scanAlerts(async(start,{end})=>batch(start,end,1000,[fake('x'+start)]),()=>{},{maxPage:7});
 assert.equal(result.coverage.capped,true);
 assert.equal(result.coverage.complete,false);
 assert.equal(result.coverage.planned,3);
});
test('si no se puede leer el primer lote se notifica el error sin ofrecer fichas antiguas',async()=>{
 const result=await scanAlerts(async()=>{throw Error('fuente sin respuesta')});
 assert.equal(result.state.fbi.state,'error');assert.equal(result.items.length,0);assert.equal(result.coverage.complete,false);
});
