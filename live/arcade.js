;(()=>{
const style=document.createElement('style')
style.textContent=`
.srSprite{display:block;width:1.45em;height:1.45em;margin:auto;image-rendering:pixelated;filter:drop-shadow(0 2px 0 #271e4840);animation:breathe 1.45s steps(2) infinite;transform-origin:bottom}
@keyframes breathe{50%{transform:scaleY(.91) scaleX(1.04)}}
@keyframes popIn{from{opacity:0;scale:.6;translate:0 8px}to{opacity:1;scale:1;translate:0 0}}
.srTalk,.srEmote{position:absolute;pointer-events:none;transform:translateX(-50%);z-index:11}
.srTalk{border:2px solid #2a2453;background:#fff;color:#241e4b;border-radius:13px;padding:7px 12px;font:700 15px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;min-width:44px;width:max-content;max-width:215px;overflow-wrap:anywhere;box-shadow:0 3px 0 #27225650;animation:popIn .18s both;text-align:center}
.srTalk:after{content:"";position:absolute;bottom:-7px;left:var(--tail,50%);width:10px;height:10px;background:white;border-right:2px solid #2a2453;border-bottom:2px solid #2a2453;transform:translateX(-50%) rotate(45deg)}
.srEmote{font-size:34px;filter:drop-shadow(0 2px 2px #2f204950)}
.phone .srTalk{font-size:13px;max-width:180px}
`
document.head.append(style)
const palette=['#febe36','#79caff','#90e464','#ff957e','#ef9ffc','#b6b5ff','#ff9953','#fbcfa0','#8ae7d8','#ff86b9']
const icons=['🐥','🐧','🐸','🐱','🐰','🐼','🦊','🐹','🐨','🐯']
const sprites=new Map()
function sprite(icon){
 const idx=Math.max(0,icons.indexOf(icon))
 if(!sprites.has(idx)){
 const c=document.createElement('canvas');c.width=18;c.height=18
 const g=c.getContext('2d'),dark='#28214a',body=palette[idx]
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const ears=[['.......##.........','......#aa#........','.......#a#........'],['..................','..................','..................'],['....###....###....','...#aaa#..#aaa#...','...#a#a#..#a#a#...'],['..##..........##..','..#a#........#a#..','..#aa##....##aa#..'],['....###....###....','....#a#....#a#....','....#a#....#a#....']][idx%5]
 const lines=[...ears,'....##########....','...#aaaaaaaaaa#...','..#aawwaaaaaaaa#..','..#awaaaaaaaaaa#..','.#aaaa#aaaa#aaaa#.','.#aaaa#aaaa#aaaa#.','.#aappawwwwaapp a#.'.replace(' ',''),'.#aaawww##wwwaaa#.','.#aaawwwwwwwwaaa#.','..#aaawwwwwwaaa#..','..#saaaaaaaaaas#..','...##ssssssss##...','....##########....','....#aa#..#aa#....','....####..####....']
 lines.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')box(x,y,1,1,({'#':dark,a:body,s:'#cd7492',w:'#fff8e7',p:'#ff6383'})[v])}))
 sprites.set(idx,c.toDataURL())
 }
 const img=document.createElement('img');img.className='srSprite';img.alt=icon;img.src=sprites.get(idx);img.draggable=false;return img
}
function arena(root,mobile){
 let last=0
 const bubbles=new Map()
 return (events,avatars)=>{
 const positions=new Map(avatars.map(a=>[a.key,a.x]))
 function align(node,x){
 const offset=mobile?96:116,w=mobile?root.clientWidth:960
 const px=w*x/100,mid=Math.max(offset,Math.min(w-offset,px))
 node.style.left=mid+'px';node.style.setProperty('--tail',Math.max(12,Math.min(node.offsetWidth-12,node.offsetWidth/2+px-mid))+'px')
 }
 for(const [k,n] of bubbles)if(positions.has(k))align(n,positions.get(k))
 for(const ev of events||[]){
 if(ev.seq<=last)continue
 last=ev.seq
 if(ev.age>7500)continue
 const x=positions.get(ev.key)??ev.x
 const node=document.createElement('div');node.textContent=ev.text
 node.style.bottom=(mobile?79:68)+'px'
 if(ev.type==='react'){
 node.className='srEmote';node.style.left=x+'%';root.append(node)
 node.animate([{translate:'0 0',scale:.7},{translate:'10px -35px',scale:1.35,offset:.3},{translate:'-6px -105px',opacity:1,offset:.75},{translate:'6px -145px',opacity:0}],{duration:2600,easing:'ease-out'}).onfinish=()=>node.remove()
 }else{
 bubbles.get(ev.key)?.remove();bubbles.delete(ev.key)
 if(bubbles.size>=(mobile?2:5)){const k=bubbles.keys().next().value;bubbles.get(k).remove();bubbles.delete(k)}
 node.className='srTalk';root.append(node);align(node,x)
 for(const other of bubbles.values())if(Math.abs(other.offsetLeft-node.offsetLeft)<180)node.style.bottom=(parseFloat(other.style.bottom)+other.offsetHeight+8)+'px'
 bubbles.set(ev.key,node)
 setTimeout(()=>{node.remove();if(bubbles.get(ev.key)===node)bubbles.delete(ev.key)},6500)
 }
 }
 }
}
window.SRArcade={sprite,arena}
})()
