// Run against wrangler dev --local --env preview --port 18749 --persist-to .cache/cover-d1
const {chromium} = require('playwright');
const sharp = require('sharp');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:18749';
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const dir='.cache/cover-d1/v3/d1/miniflare-D1DatabaseObject/';
const dbs=fs.readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.sqlite$/.test(n));
assert.equal(dbs.length,1);
const db=new DatabaseSync(dir+dbs[0],{readOnly:true});
const rows=()=>db.prepare('SELECT id,name,path,props,sid FROM shipsite_events ORDER BY rowid').all();
console.log('migrations',db.prepare('select name from d1_migrations').all());
const endpoint=origin+'/api/_site/events';
async function verify(browser,width){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390});
  page.setDefaultTimeout(7000);
  const events=[];
  const before=rows().length;
  console.log(width,'SQL before',before);
  page.on('response',res=>{if(res.url()===endpoint)events.push(res)});
  await page.goto(origin+'/pricing/',{waitUntil:'networkidle'});
  const text=await page.locator('main').innerText();
  const order=['Available now','How do I cancel my subscription?', 'How do I ask for a refund?'].map(s=>text.toLowerCase().indexOf(s.toLowerCase()));
  assert(order[0]>=0 && order[1]>order[0] && order[2]>order[0],text);
  assert.match(text,/coming soon/i);
  const samples=await page.locator('figure').evaluateAll(fs=>fs.map(f=>({title:f.querySelector('strong').textContent,photo:f.querySelector('a').pathname,proof:f.querySelector('img').getAttribute('src')})));
  assert.equal(samples.length,2);
  for(const {title,photo,proof} of samples){
    await page.goto(origin+'/',{waitUntil:'networkidle'});
    const review=page.getByText('Share a review (optional)');
    assert(!await review.isVisible());
    await page.locator('input[type=file]').first().setInputFiles('public'+photo);
    await page.locator('#title').fill(title);
    await page.locator('#artist').fill('Late Signal');
    const canvas=page.locator('canvas[aria-label="Edited square cover"]');
    await canvas.waitFor();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    assert(!await review.isVisible());
    const preview=Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64');
    const [file]=await Promise.all([page.waitForEvent('download'),page.locator('[data-tool-primary][data-operation=cover]').click()]);
    const png=sharp(await file.path());
    const meta=await png.metadata();
    assert.deepEqual([meta.format,meta.width,meta.height],['png',1080,1080]);
    await review.waitFor();
    await page.waitForLoadState('networkidle');
    assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[1080,1080]);
    const pixels=im=>im.removeAlpha().raw().toBuffer();
    assert((await pixels(png.clone())).equals(await pixels(sharp(preview))));
    const ref=await pixels(sharp('public'+proof));
    const out=await pixels(png.resize(640,640));
    assert.equal(ref.length,out.length);
    const mae=out.reduce((sum,v,i)=>sum+Math.abs(v-ref[i]),0)/out.length;
    console.log(width,title,meta.format,meta.width,meta.height,'preview identical, proof MAE',mae);
    assert(mae<6);
  }
  const expected=['page_view','price_view',...Array(2).fill(['page_view','task_start','task_complete','export']).flat()];
  const stored=rows().slice(before);
  console.log(width,'SQL after',rows().length, stored.map(r=>r.name),events.map(r=>r.status()));
  assert.deepEqual(stored.map(r=>r.name).sort(),expected.sort());
  assert.equal(events.length,expected.length);
  for(const res of events){
    assert.equal(res.status(),204);
    const req=res.request(), body=req.postDataJSON(),key=req.headers()['idempotency-key'];
    assert.deepEqual(Object.keys(body).sort(),['name','path','props']);
    assert.equal(body.props.probe,1);
    assert(Object.keys(body.props).every(k=>['probe','site_version_id'].includes(k)));
    const row=stored.find(r=>r.id==='evt_'+key.replaceAll('-',''));
    assert.deepEqual([row.name,row.path,JSON.parse(row.props),row.sid],[body.name,body.path,body.props,'']);
    const retry=await page.request.post(endpoint,{headers:{Origin:origin,'Idempotency-Key':key},data:body});
    assert.equal(retry.status(),204);
  }
  for(const signal of ['DNT','Sec-GPC']){
    const reply=await page.request.post(endpoint,{headers:{Origin:origin,[signal]:'1'},data:{name:'export',path:'/',props:{probe:1}}});
    assert.equal(reply.status(),204);
  }
  for(const [name,path] of [['purchase','/'],['page_view','/?x']]){
    assert.equal((await page.request.post(endpoint,{headers:{Origin:origin},data:{name,path,props:{probe:1}}})).status(),400);
  }
  assert.deepEqual(rows().slice(before),stored);
  console.log('SQL after replay and privacy checks',rows().length);
  await page.close();
}
(async()=>{const browser=await chromium.launch();try{for(const width of [1440,390])await verify(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
