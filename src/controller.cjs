/* Integration test for the standalone HTML. Lightweight DOM substitute, no layout engine. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
let raw=null;
const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}};
function run(width,db=storage){
 const nodes={},handlers={},location={hash:''};
 function el(id){
  return nodes[id]??={id,style:{},value:'',dataset:{},innerHTML:'',textContent:'',disabled:false,
   classList:{toggle(){}},querySelector(){return el('i')},setAttribute(){},focus(){this.focused=true},scrollIntoView(){this.shown=true},showModal(){this.open=true},close(){this.open=false},
   querySelectorAll(s){
    const k=s.slice(6,-1);return [...this.innerHTML.matchAll(new RegExp('data-'+k+'="(.*?)"','g'))].map(m=>{const btn=el(k+m[1]);btn.dataset[k]=m[1];return btn})
   }};
 }
 el('empty').content=el('content');el('conf').value='0';
 const window={innerWidth:width,addEventListener:(k,cb)=>handlers[k]=cb,scrollTo(){}};
 const ctx={document:{getElementById:el,querySelectorAll:()=>[]},window,localStorage:db,location,setTimeout(){},clearTimeout(){}};
 vm.runInNewContext(code,ctx);
 return {el,go:k=>{location.hash='#'+k;handlers.hashchange()},click:id=>el(id).onclick(),submit:()=>el('entry').onsubmit({preventDefault(){}})};
}
for (const width of [1366,360]){
 raw=null;
 const {el,submit,click,go}=run(width);
 submit();assert.match(el('error').textContent,/название/);
 el('title').value='Статья';el('abstract').value='мало';submit();assert.match(el('error').textContent,/аннотацию/);
 click('example');click('yes');
 const save=storage.setItem;storage.setItem=()=>{throw Error('quota')};submit();
 assert.match(el('error').textContent,/Не удалось/);assert.equal(raw,null);storage.setItem=save;
 submit();assert.match(el('result').innerHTML,/Анна Белова/);assert.equal(JSON.parse(raw).length,4);
 assert.equal(!!el('result').shown,width<=800);
 submit();assert.equal(JSON.parse(raw).length,4);assert.match(el('toast').textContent,/Повторная/);
 el('abstract').value+=' Другая версия';submit();assert.match(el('body').innerHTML,/другой аннотацией/);click('yes');
 click('choose0');click('cancel');assert.equal(JSON.parse(raw).length,4);
 click('choose0');click('yes');assert.equal(JSON.parse(raw).length,5);
 const reopened=run(width);reopened.go('journal');assert.match(reopened.el('journal').innerHTML,/Анна Белова/);
 reopened.click('open3');assert.doesNotMatch(reopened.el('result').innerHTML,/data-choose/);
 reopened.click('open2');assert.match(reopened.el('result').innerHTML,/ручной проверки/);
 reopened.go('metrics');
 assert.deepEqual([...reopened.el('metrics').innerHTML.matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1]),['3','2','1','2','100%']);
 const locked=run(width,{getItem(){throw Error('denied')}});assert.ok(locked.el('submit').disabled);assert.match(locked.el('warning').textContent,/отключена/);
 console.log('OK: обработчики формы, журнал, подтверждение, метрики, доступ; innerWidth = '+width);
}
assert.match(html,/@media\(max-width:800px\)[^@]+\.columns\{grid-template-columns:100%\}/);
console.log('OK: CSS содержит мобильное правило. Визуализация в DOM-макете не проверяется.');
