const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../public/gaming-catalog.html'),'utf8');
const extract=id=>JSON.parse(html.match(new RegExp('<script type="application/json" id="'+id+'">([\\s\\S]*?)</script>'))[1]);
const data=extract('games'),audit=extract('audit-meta');
assert(data.length>=13);assert.equal(new Set(data.map(g=>g.id)).size,data.length);
assert(data.every(g=>g.gb>0&&(g.ram===null||g.ram>0)&&g.source==='https://store.steampowered.com/app/'+g.id+'/'));
assert.equal(data.filter(g=>g.benchmark).length,3);assert.equal(audit.verified_unique,data.length);assert.equal(audit.processed+audit.pending,1559);
class Element{constructor(){this.children=[];this.style={};this.dataset={};this.handlers={};this.value='';this.checked=false;this.textContent='';this.classList={add:()=>{}};}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}setAttribute(k,v){this[k]=v}addEventListener(k,v){this.handlers[k]=v}querySelector(){return null}focus(){}}
function app(dataset){const elements={},get=id=>elements[id]??=new Element();get('games').textContent=JSON.stringify(dataset);get('audit-meta').textContent=JSON.stringify({...audit,verified_unique:dataset.length});get('sort').value='size';get('reserve').value='20';const ctx={document:{getElementById:get,createElement:()=>new Element()},console};vm.createContext(ctx);vm.runInContext(html.match(/<script>\s*([\s\S]*?)<\/script>/)[1],ctx);return {get,trigger:(id,value,field='value')=>{get(id)[field]=value;get(id).handlers.input()},click:id=>get('cards').children.flatMap(c=>c.children).find(c=>c.dataset.gameId===String(id)).handlers.click(),count:()=>get('cards').children.length};}
const {get,trigger,click,count}=app(data);assert.equal(count(),Math.min(24,data.length));
trigger('search','grand theft auto v enhanced');assert.equal(count(),1);trigger('search','not a game xzxyz');assert.match(get('cards').children[0].textContent,/No games/);trigger('search','');
trigger('bench',true,'checked');assert.equal(count(),3);trigger('bench',false,'checked');
trigger('tier','light');assert.equal(count(),Math.min(24,data.filter(g=>g.tier==='light').length));trigger('tier','');
trigger('free','100');trigger('fits',true,'checked');assert.equal(count(),Math.min(24,data.filter(g=>g.gb<=80).length));
trigger('search','cyberpunk 2077');click(1091500);assert.match(get('space').textContent,/10 GB remaining/);
trigger('fits',false,'checked');trigger('search','grand theft auto v enhanced');click(3240220);assert.match(get('space').textContent,/95 GB over/);
get('clear').handlers.click();assert.match(get('total').textContent,/0 GB/);trigger('search','');
trigger('sort','large');assert.equal(get('cards').children[0].children[1].children[0].textContent,Number(Math.max(...data.map(g=>g.gb)).toFixed(3)).toLocaleString('en-US')+' GB');
const fixtures=Array.from({length:80},(_,i)=>({...data[0],id:900000000+i,title:'TEST FIXTURE '+i,gb:1000+i,benchmark:null,tier:'unrated',ram:null}));
const test=app([...data,...fixtures]);assert.equal(test.count(),24);test.get('more').handlers.click();assert.equal(test.count(),48);test.trigger('search','TEST FIXTURE 79');assert.equal(test.count(),1);assert.equal(test.get('more').hidden,true);assert.match(test.get('cards').children[0].children[2].textContent,/not stated/);
console.log('PASS: verified unique dataset, provenance, search, empty state, tier, benchmark, storage math, sorting, pagination and null RAM. Simulated DOM; no hardware performance assertion.');
