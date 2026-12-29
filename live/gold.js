;(()=>{
const css=document.createElement('style')
css.textContent=`
@keyframes mineDrop{0%{transform:translateY(-28px) scale(.4);opacity:0}65%{transform:scale(1.15,.82)}85%{transform:translateY(-4px)}}
@keyframes mineHit{0%,100%{transform:rotate(28deg)}55%{transform:rotate(-50deg) translate(-6px,5px)}}
@keyframes mineBreak{0%,82%{opacity:1;clip-path:inset(0)}100%{opacity:0;clip-path:inset(0 50%)}}
@keyframes mineSpark{0%,100%{opacity:.25;transform:scale(.5)}50%{opacity:1;transform:scale(1.15)}}
@keyframes mineBurst{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0;transform:translate(var(--xx),var(--yy)) rotate(260deg)}}
.mineNew,.mineStar{transform-box:fill-box;transform-origin:center bottom}
.mineNew{animation:mineDrop .4s ease-out}
.mineStar{animation:mineSpark 1.7s infinite;transform-origin:center}
.mineCurtain{position:absolute;inset:0;z-index:2;background:#112740;color:white;display:grid;place-content:center;justify-items:center;gap:12px;pointer-events:auto;animation:mineBreak 1.55s both;overflow:hidden}
.mineCurtain img{width:78px;image-rendering:pixelated;animation:mineHit .44s 3;transform-origin:40% 80%}
.mineCurtain i{position:absolute;left:50%;top:54%;width:8px;height:8px;background:#ffd361;animation:mineBurst .44s .2s 3 both}
@media(prefers-reduced-motion:reduce){.mineNew,.mineStar,.mineCurtain,.mineCurtain *{animation:none!important}.mineCurtain{display:none}}
`
document.head.append(css)
const art={
 pick:['.....kkk.....','...kkwwwkk...','..kwwsswwkk..','.kwsskkagwsk.','kssk..kgaksk.','kk...kgak.ksk','....kgak..ksk','...kgak...kkk','..kgak.......','.kgak........','kgak.........','kak..........','.k...........'],
 gold:['......w......','.....www.....','......w......','....kkkkk....','...kwyyygk...','..kwyggaagk..','.kkkkkkkkkkk.','.kwyyygkwyygk','kwygaggkyggak','kgggaakggaaak','kkkkkkkkkkkkk'],
 rock:['.............','....kkkk.....','..kkwsssk....','.kwsssbbskk..','kwsssbkbbssk.','ksskbkkbbbak.','kbbkkbbbbaak.','.kkkkkkkkkk..']
}
const icons={}
for(const [kind,rows] of Object.entries(art)){
 const c=document.createElement('canvas');c.width=c.height=13
 const ctx=c.getContext('2d')
 rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.'){ctx.fillStyle=({k:'#152941',w:'#fffbe8',s:'#b7d8eb',b:'#7891ac',a:'#a45522',g:'#ef9825',y:'#ffe65e'})[v];ctx.fillRect(x,y,1,1)}}))
 icons[kind]=c.toDataURL()
}
window.mineIcon=kind=>icons[kind]
window.mineReveal=(target,round)=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const cover=document.createElement('div')
 cover.className='mineCurtain'
 cover.innerHTML='<img alt="" src="'+icons.pick+'"><b>'+(round===1?'금광을 찾는 중…':'1년 뒤, 2006년으로…')+'</b>'
 for(let j=0;j<12;j++){
 const chip=document.createElement('i')
 chip.style.setProperty('--xx',Math.round(96*Math.cos(j*.52))+'px')
 chip.style.setProperty('--yy',Math.round(74*Math.sin(j*.52))+'px')
 cover.append(chip)
 }
 target.append(cover)
 setTimeout(()=>cover.remove(),1600)
}
window.goldMap=(g,own=false,previous=Infinity)=>{
 const regions=g.sectors||[]
 let svg='<svg viewBox="0 0 900 400" style="display:block;width:100%!important;height:auto!important;max-height:none!important;aspect-ratio:9/4;background:white" xmlns="http://www.w3.org/2000/svg">'
 if(g.round===2)regions.forEach((letter,i)=>{
 const x=i%2*450,y=Math.floor(i/2)*200,done=!!g.results
 const bg=done?([0,3].includes(i)?'#ffdb82':'#e9edf0'):'#edf2f6'
 svg+='<g transform="translate('+x+' '+y+')"><rect width="450" height="200" stroke="white" stroke-width="5" fill="'+bg+'"/>'
 function row(v,yy,size,color='#10233d'){
 svg+='<text x="225" y="'+yy+'" text-anchor="middle" style="stroke:none;fill:'+color+'" font-family="sans-serif" font-size="'+size+'" font-weight="700">'+v+'</text>'
 }
 row(letter,done?56:42,own?34:28)
 if(done){
 row(g.results[i],116,own?33:34)
 row(g.distribution[i]+'명 선택',164,own?29:22,'#43586c')
 const count=Math.max(1,g.distribution.reduce((a,b)=>a+b,0))
 svg+='<rect x="45" y="180" width="360" height="7" rx="3" style="stroke:none;fill:#ffffffaa"/><rect x="45" y="180" width="'+360*g.distribution[i]/count+'" height="7" rx="3" style="stroke:none;fill:#214963"/>'
 }
 svg+='</g>'
 })
 if(g.results)return svg+'</svg>'
 if(g.round===1){
 const found=!!g.zones
 svg+='<defs><pattern id="survey" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M22 25h6m-3-3v6" style="fill:none;stroke:'+(found?'#344961':'#dfE7ed')+';stroke-width:1.2"/></pattern><pattern id="ore" width="32" height="24" patternUnits="userSpaceOnUse"><rect width="32" height="24" style="fill:#ffcd46;stroke:none"/><path d="M1 6h8v4h-8zM19 15h5v5h-5z" style="fill:#f7b439;stroke:none"/></pattern></defs><rect width="900" height="400" style="fill:'+(found?'#1c324b':'white')+';stroke:none"/><rect width="900" height="400" style="fill:url(#survey);stroke:none"/>'
 for(const [x,y] of g.zones||[]){
 svg+='<g transform="translate('+x+' '+y+')"><circle r="85" style="fill:url(#ore);stroke:#fff3a4;stroke-width:4"/><circle r="77" style="fill:none;stroke:#ac6814;stroke-width:1.5;stroke-dasharray:5 6"/><image href="'+icons.gold+'" width="72" height="72" x="-36" y="-40" style="image-rendering:pixelated"/>'
 for(let j=0;j<7;j++){
 const x1=Math.round(60*Math.cos(j*.9)),y1=Math.round(60*Math.sin(j*.9))
 svg+='<g transform="translate('+x1+' '+y1+')"><path class="mineStar" d="M-8 0L-2 -2 0 -10 2 -2 8 0 2 2 0 10 -2 2Z" style="animation-delay:-'+j*.31+'s;fill:white;stroke:none"/></g>'
 }
 svg+='</g>'
 }
 }
 const dots=g.dots||[],dense=dots.length>32
 const size=own?66:dense?22:32,font=own?27:dense?12:15
 const boxes=[],h=size+font+5
 let index=0,labels='',pins='',links=''
 for(const [x,y,hit,name,icon] of dots){
 const color=hit==null?'#203961':hit?'#027657':'#a54548'
 const rad=own?11:dense?4:6
 pins+='<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+color+'" style="stroke:white;stroke-width:2"/>'
 if(!name)continue
 const safe=name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const len=Array.from(name).reduce((a,c)=>a+(c.charCodeAt(0)<128?.6:1),0)
 const w=Math.max(size+6,Math.min(own?400:dense?58:120,len*font+12))
 let a,b,best=Infinity
 const tryAt=(cx,cy)=>{
 const left=Math.max(1,Math.min(899-w,cx-w/2)),top=Math.max(1,Math.min(399-h,cy-h/2))
 const dist=(left+w/2-x)**2+(top+h/2-y)**2
 if(own&&g.zones?.some(([u,v])=>left<u+30&&left+w>u-30&&top<v+30&&top+h>v-30))return
 if(g.round===2&&regions.some((_,i)=>left<i%2*450+368&&left+w>i%2*450+82&&top<Math.floor(i/2)*200+48&&top+h>Math.floor(i/2)*200))return
 if(dist>=best||boxes.some(t=>left<t.x+t.w+1&&left+w+1>t.x&&top<t.y+h+1&&top+h+1>t.y))return
 if(x>left-rad&&x<left+w+rad&&y>top-rad&&y<top+h+rad)return
 a=left;b=top;best=dist
 }
 tryAt(x,y-h/2-rad-2)
 if(best===Infinity){
 tryAt(x,y+h/2+rad+2)
 for(let k=1;k<24&&best===Infinity;k++)for(let j=0;j<24;j++){
 const theta=j*Math.PI/12
 tryAt(x+Math.cos(theta)*k*20,y+Math.sin(theta)*k*20)
 }
 }
 if(best===Infinity){a=Math.min(899-w,Math.max(0,x-w/2));b=y<200?y+8:y-h-8}
 boxes.push({x:a,y:b,w})
 const mid=a+w/2,src=window.SRArcade.sprite(icon).src
 links+='<line x1="'+x+'" y1="'+y+'" x2="'+mid+'" y2="'+(b+h/2)+'" stroke="'+color+'" stroke-opacity=".55" stroke-width="1.4"/>'
 labels+='<g class="goldPlayer'+(index++>=previous?' mineNew':'')+'"><image href="'+src+'" x="'+(mid-size/2)+'" y="'+b+'" width="'+size+'" height="'+size+'" style="image-rendering:pixelated"/><rect x="'+a+'" y="'+(b+size)+'" width="'+w+'" height="'+(font+5)+'" rx="5" fill="'+color+'"/><text x="'+mid+'" y="'+(b+h-4)+'" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="'+font+'" style="fill:white!important;stroke:none!important" '+(len*font>w-9?'textLength="'+(w-9)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+safe+'</text></g>'
 }
 svg+=links+labels+pins
 return svg+'</svg>'
}
})()
