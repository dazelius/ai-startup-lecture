function setupWorld(){
 const world=$('world'),canvas=$('scenery')
 function paint(){
 const w=canvas.width=192,h=canvas.height=Math.max(95,Math.round(world.clientHeight*192/world.clientWidth))
 const g=canvas.getContext('2d')
 let seed=719
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),a,b)}
 const sky=g.createLinearGradient(0,0,0,h)
 ;['#302972','#725acf','#ef94cd','#ffc09b'].forEach((v,i)=>sky.addColorStop(i/3,v))
 box(0,0,w,h,sky)
 for(let j=0;j<68;j++){const x=rnd()*w,y=rnd()*h*.62;box(x,y,1,1,'#fff9d4');if(j%9===0){box(x-1,y,3,1,'#fff');box(x,y-1,1,3,'#fff')}}
 for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++)if(x*x+y*y<141&&(x-5)**2+(y+4)**2>90)box(155+x,h*.25+y,1,1,'#fff6b7')
 for(const [x,y] of [[6,h*.43],[87,h*.25],[127,h*.55],[-15,h*.66]]){
 for(const [a,b,l,t]of [[0,0,42,2],[8,-3,31,4],[15,-6,15,3],[18,-8,9,2],[44,0,5,2]])box(x+a,y+b,l,t,'#ffdaf870')
 }
 for(let i=0;i<3;i++)for(let x=0;x<w;x+=2){
 const y=h*(.58+i*.105+.07*Math.sin(x*.078+i*3.1)+.035*Math.sin(x*.17+i))
 box(x,y,2,h,['#9b65b0','#70549e','#453b83'][i])
 }
 for(let i=0;i<34;i++){
 const x=Math.floor(rnd()*w),height=6+Math.floor(rnd()*17)
 for(let k=0;k<height;k++)box(x-Math.floor(k/4),h-15-height+k,1+2*Math.floor(k/4),1,'#35316a')
 }
 box(0,h-15,w,15,'#261f4c');box(0,h-14,w,4,'#4ab69b');box(0,h-14,w,2,'#adf99a')
 for(let i=0;i<120;i++)box(rnd()*w,h-9+rnd()*9,3,2,'#41336c')
 for(let i=0;i<25;i++){const x=rnd()*w;box(x,h-17,1,3,'#7fdd88');box(x-1,h-18,3,2,i%2?'#f7add7':'#ffe475')}
 }
 new ResizeObserver(()=>{if(world.clientWidth)paint()}).observe(world)
 const events=SRArcade.arena(world,true),others=new Map()
 let icon,last=''
 return state=>{
 if(!state.name)return
 if(icon!==state.icon){icon=state.icon;$('pet').replaceChildren(SRArcade.sprite(icon))}
 const list=state.avatars||[]
 const visible=list.filter(a=>a.key!==state.self).slice(0,12)
 for(const [key,node] of others)if(!visible.some(a=>a.key===key)){node.remove();others.delete(key)}
 for(const a of visible){
 let node=others.get(a.key)
 if(!node){node=document.createElement('div');node.className='other';node.append(SRArcade.sprite(a.icon));const label=document.createElement('span');label.textContent=a.name;node.append(label);world.append(node);others.set(a.key,node)}
 node.style.left=a.x+'%'
 }
 events(state.events,list)
 const data=state.chat||[]
 if(last!==data.at(-1)?.seq){
 last=data.at(-1)?.seq
 const feed=$('feed');feed.replaceChildren()
 for(const a of data){const row=document.createElement('div'),name=document.createElement('strong');name.textContent=a.name;row.append(name,document.createTextNode(a.text));feed.append(row)}
 feed.scrollTop=feed.scrollHeight
 }
 }
}
