const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const p=await b.newPage();await p.setViewport({width:1400,height:900});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.dismiss());
 await p.goto('file:///tmp/gen/deck.html#document');await new Promise(r=>setTimeout(r,2000));
 const n=await p.evaluate(()=>document.querySelectorAll('#canvas').length);
 console.log('errors',errs,'canvas',n, await p.evaluate(()=>document.getElementById('page-count')?.textContent));
 // overflow check over slides by clicking thumbs
 const thumbs=await p.$$('.thumb, [class*=thumb-row], .slide-thumb');console.log('thumbs',thumbs.length);
 const cnt=await p.evaluate(()=>document.querySelectorAll('.thumb-preview').length);console.log('previews',cnt);
 for(let i=0;i<cnt;i++){
  await p.evaluate(i=>document.querySelectorAll('.thumb-preview')[i].click(),i);await new Promise(r=>setTimeout(r,250));
  const over=await p.evaluate(()=>[...document.querySelectorAll('#canvas .text-item')].map(el=>{const c=el.querySelector('.text-content')||el;return c.scrollHeight-el.clientHeight}).filter(v=>v>4));
  if(over.length)console.log('slide',i+1,'overflow',over);
  const c=await p.$('#canvas');await c.screenshot({path:`/tmp/gen/s${String(i+1).padStart(2,'0')}.png`});
 }
 await b.close();
})();
