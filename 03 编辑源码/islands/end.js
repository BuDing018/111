let W,H,dirty=true,pixelRatio,inside=false,view=0,running=false,distance=0,velocity=0,steps=[1,1.5,2,.5],gear=0,auto=false,night=false,elapsed=0,idle=0,hidden=false
const icons={
 balcony:'<path d="M4 20V10a8 8 0 0 1 16 0v10M2 20h20M2 13h20M8 13v7m4-7v7m4-7v7"/>',
 train:'<path d="M5 20h14M8 17l-3 5m11-5 3 5M8 13h.1M16 13h.1M5 10h14"/><rect x="5" y="2" width="14" height="15" rx="4"/>',
 lens:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M9 3h6M12 7v2"/>',
 wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="7" r="1.6"/><circle cx="17" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/><circle cx="7" cy="12" r="1.6"/>',
 cab:'<path d="M4 18a10 10 0 1 1 16 0H4ZM5 12h2m10 0h2M12 6v2m0 7 4-6"/><circle cx="12" cy="15" r="1.5"/>',
 film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M8 4v5m8-5v5M8 15v5m8-5v5"/>',
 sky:'<path d="M3 20V10a9 9 0 0 1 18 0v10H3Zm0-4 5-5 4 4 4-3 5 5"/><circle cx="14" cy="8" r="1.6"/>',
 moon:'<path d="M21 14a9 9 0 1 1-11-11 8 8 0 0 0 11 11Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 clean:'<path d="M2 12Q12-3 22 12Q12 27 2 12ZM3 3l18 18"/><circle cx="12" cy="12" r="3"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 exit:'<path d="M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5"/>',
 orbit:'<path d="M18 8c2.2 1 4 2 4 4 0 3-4 5-10 5S2 15 2 12c0-2 2-3.5 5-4.5m-3-2 3 2-2 3"/><circle cx="12" cy="10" r="3"/>',
 reset:'<path d="M3 10a9 9 0 1 1 1 7m-1-12v5h5"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
 play:'<path fill="currentColor" d="M6 4l13 8-13 8Z"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 drag:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'}
function icon(key,label=''){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[key]+'</svg>'+(label?'<span>'+label+'</span>':'')}
for(let s of ['clean','full','minus','plus','reset'])el(s).innerHTML=icon(s)
el('orbit').innerHTML=icon('orbit')
el('mood').innerHTML=icon('moon')
function invalidate(){dirty=true}
let hintTimer
function hint(msg,t=3400){
 clearTimeout(hintTimer);el('help').innerHTML=icon('drag')+msg;el('help').style.opacity=1
 hintTimer=setTimeout(hideHint,t)
}
function hideHint(){el('help').style.opacity=0}
let large=()=>Math.min(window.devicePixelRatio||1,2,2100/Math.max(W,H)),low=false
function pixel(vv){if(abs(vv-pixelRatio)<.012)return;pixelRatio=vv;renderer.setPixelRatio(pixelRatio);renderer.setSize(W,H,false);invalidate()}
function resize(){
 W=innerWidth;H=innerHeight;cam.aspect=W/H;pixelRatio=0;pixel(large());cam.updateProjectionMatrix();invalidate()
}
const pos=v(),up=v(0,1,0)
let theta,phi,radius,zoom=1,ft=0,off=v(),lastT=0,drag=false,transition=0,settle=0
function setAuto(on){auto=on;el('orbit').classList.toggle('enabled',on);el('orbit').setAttribute('aria-pressed',''+on);invalidate()}
function setNight(val){night=val;colorScheme(+val);el('mood').innerHTML=icon(val?'sun':'moon');el('mood').setAttribute('aria-pressed',''+val);invalidate()}
function run(on){running=!!on;el('run').innerHTML=icon(on?'stop':'play',on?'停车':'发车');el('run').classList.toggle('enabled',on);el('run').setAttribute('aria-pressed',''+on);invalidate()}
function setSpeed(k){gear=k%steps.length;el('speed').textContent=steps[gear]+'×';invalidate()}
function render(){viewpoint();renderer.render(scene,cam);dirty=false}
function lower(){if(large()>1.15)pixel(min(1.085,large()));clearTimeout(settle);settle=setTimeout(()=>{if(!auto&&!running&&!drag)pixel(large())},450)}
let mistOpen=true
const nav=[['world','全景'],['train','跟车'],['wheel','动轮'],['cab','驾驶舱'],['film','影院'],['sky','观景厅'],['balcony','尾车']]
icons.world='<path d="M2 17 9 5l6 12m-3-6 4-5 6 11H2M5 20h14"/><circle cx="17" cy="3" r="1.4"/>'
icons.drop='<path d="M2 5h3c8 0 5 13 15 13m-4-4 4 4-4 4M3 10v7m4-6v6"/>'
icons.pin='<path d="M12 21S4 13 4 9a8 8 0 1 1 16 0c0 4-8 12-8 12Z"/><circle cx="12" cy="9" r="2.6"/>'
icons.cloud='<path d="M6 18a4 4 0 1 1 0-8 6 6 0 0 1 12-.6 4.3 4.3 0 0 1 0 8.6Z"/>'
let stops=[['海岸灯塔',0],['瀑布岛',81.2],['双层拱桥',144],['山间隧道',170.8],['云间站',stopsAt.station],['胶片光环',stopsAt.gate-7],['天文台',stopsAt.top],['云海俯冲',stopsAt.drop-5],['贴海长桥',416]]
const marks=[-9,43,124,164,222,264,281,312,382,520]
let current=-1,menu=el('places'),buttons=nav.map(([key,t],i)=>{let b=document.createElement('button');b.innerHTML=icon(key,t);b.onclick=()=>select(i);el('nav').appendChild(b);b.title=(i+1)+' · '+t;return b})
const stopButtons=stops.map(([title,d],i)=>{
 const b=document.createElement('button');b.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><span>'+title+'</span>'
 b.onclick=()=>{jump(d);closeMenu()}
 menu.appendChild(b);return b
})
function jump(d){
 distance=d;velocity=0;run(false)
 for(let c of curtains)c.x=c.v=0
 updateHems();parts(distance,elapsed,0);invalidate()
}
function closeMenu(){menu.hidden=true;el('stop').setAttribute('aria-expanded','false')}
function locationName(){
 let i=marks.findIndex(s=>s>wrap(distance))-1
 if(i<0)i=0
 if(current===i)return
 current=i
 el('stop').innerHTML=icon('pin',stops[i][0])+'<svg class="chev" viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>'
 stopButtons.forEach((b,k)=>b.classList.toggle('here',k===i))
}
el('stop').onclick=()=>{menu.hidden=!menu.hidden;el('stop').setAttribute('aria-expanded',String(!menu.hidden))}
document.addEventListener('pointerdown',e=>{if(!el('stations').contains(e.target))closeMenu()})
el('dive').innerHTML=icon('drop','俯冲')
el('dive').onclick=()=>{jump(stopsAt.drop-6.5);select(3,true);setSpeed(0);run(true);hideHint()}
el('cloud').innerHTML=icon('cloud')
el('cloud').onclick=()=>{mistOpen=!mistOpen;el('cloud').classList.toggle('disabled',!mistOpen);el('cloud').setAttribute('aria-pressed',String(mistOpen));invalidate()}
function pose(k){
 view=k;inside=k>=3&&k<=5;inCabin.value=+inside;document.body.classList.toggle('inside',inside)
 el('brand').style.visibility=(k===2?'hidden':'visible')
 buttons.forEach((b,i)=>{b.classList.toggle('sel',k===i);b.setAttribute('aria-pressed',''+(k===i))})
 zoom=1;off.set(0,0,0);setAuto(false)
 ;[theta,phi,radius,ft]=[[.019,.433,520,12],[.641,.265,23,28],[.163,.083,6.84,29],[F,-.225,0,69],[-F,-.039,0,69],[-F,-.079,0,74],[-.794,.291,10.9,33]][k]
 invalidate()
}
function select(k,silent=false){
 closeMenu();hideHint()
 if(k===view||silent||preferStill.matches){clearTimeout(transition);el('curtain').style.opacity=0;pose(k);return}
 el('curtain').style.opacity=1;clearTimeout(transition)
 transition=setTimeout(()=>{pose(k);render();el('curtain').style.opacity=0
 if(k===3)hint('红色手柄调速 · 木柄停车',3000)
 },169)
}
function viewpoint(){
 let a=cam.aspect,cy=cos(phi),dir=v(sin(theta)*cy,sin(phi),cos(theta)*cy),k=view
 cam.up.copy(up)
 cam.near=k===0?.82:inside?.028:.08
 cam.far=2250
 if(k===0){
   let p=v(0,12.9,4).add(off),r=radius*max(1,1.696/a)*zoom
   cam.position.copy(p).addScaledVector(dir,r);cam.lookAt(p);cam.fov=ft
   scene.fog.near=r+2;scene.fog.far=r+166
 }else{
   let f=positions[k===5||k===6?2:k===4?1:0]
   if(inside){
      let g=k===3?v(.265,4.244,0):k===4?v(1.959,2.406,0):v(.016,2.402,0)
      cam.position.copy(g).applyQuaternion(f.q).add(f.base)
      dir.applyQuaternion(f.q);cam.up.copy(f.y)
      cam.lookAt(cam.position.clone().add(dir))
      const rush=k===3?clamp((velocity-5.75)*1.14,0,9.5):0
      cam.fov=min(105,(ft+max(0,1.37-a)*23+ rush)*zoom)
   }else{
      let target=k===1?routePoint(distance+1.02).add(v(0,2.21,0)):localOffset(f,k===2?-.757:-.33,k===2?1.222:1.91,k===2?1.023:0)
      let ang=k===1?basis(distance,6).q:f.q
      target.add(off);dir.applyQuaternion(ang)
      const fit=max(1,(k===1?1.64:k===2?.99:1.18)/a)
      let r=radius*zoom*fit
      if(k===1){
       dir.y=max(dir.y,.072);dir.normalize()
       const s=wrap(distance),descent=ease((s-310)/22)*(1-ease((s-380)/22))
       r*=1+.463*descent
       let portal=ease((s-142)/16)*(1-ease((s-184)/14))
       if(portal>0){
         let lk=v(-1,.058,-.018).normalize()
         dir.lerp(lk,portal).normalize()
         target.lerp(positions[0].base.clone().addScaledVector(positions[0].x,4.73).addScaledVector(positions[0].y,2.48),portal)
         r+=portal*(14.5*zoom-r)
       }
       const near=portal>.48?r:avoidance(target,dir,r)
       if(near<r-1.56){
         const loft=v(dir.x,max(dir.y,1.163),dir.z).normalize()
         if(avoidance(target,loft,r)>near+1.6)dir.copy(loft)
       }
      }
      cam.position.copy(target).addScaledVector(dir,r)
      cam.position.y=max(.522,cam.position.y)
      if(k!==1)cam.up.copy(f.y)
      cam.lookAt(target);cam.fov=ft
      if(k===2||k===6){
        const s=wrap(distance+(k===2?4:-6.5)),u=ease((s-170)/4)*(1-ease((s-188)/4))
        if(u>0)cam.near=Math.max(.08,(r-1.173)*u)
      }
   }
   scene.fog.near=inside?28:39;scene.fog.far=154
 }
 cam.updateProjectionMatrix();sky.position.copy(cam.position)
 const d=wrap(distance-(k===5?6:k===4?1:k===3?-4:0))
 const f=mistOpen&&k!==0?ease((d-336)/8)*(1-ease((d-347)/11)):0
 const wind=inside?f:0
 el('veil').style.opacity=String(f*(inside?.122:.138))
 scene.fog.color.set(night?0x314b66:0xc4e4ed)
 if(wind){
    scene.fog.near=28-24.3*wind
    scene.fog.far=scene.fog.near+6.7+119.3*Math.pow(1-wind,4)
    scene.fog.color.lerp(new T.Color(night?0x8191b2:0xfffeee),wind)
 }
 if(k!==0)mist.children.forEach(o=>{
   const r=o.geometry.boundingSphere?.radius||5
   if(o.position.distanceTo(cam.position)<r*.87)o.visible=false
 })
 locationName()
}
let collisionRay=new T.Raycaster(),lastRay=null
const savedHits=new Map()
const blocks=arch.root.children.filter(o=>/群岛|洞口|望海|云间|天文台/.test(o.name))
function avoidance(target,dir,r){
 const id=dir.y>0.7?1:0,old=savedHits.get(id)
 if(old&&old.p.distanceToSquared(target)<.266&&old.u.dot(dir)>.999&&abs(old.r-r)<.01)return old.hit
 collisionRay.set(target,dir);collisionRay.far=r
 const hit=collisionRay.intersectObjects(blocks,false)[0]?.distance||r
 savedHits.set(id,{p:target.clone(),u:dir.clone(),r,hit});return hit
}
const preferStill=matchMedia('(prefers-reduced-motion: reduce)')
function advanceTrain(dt){
 let goal=running?steps[gear]*speedAt(distance):0
 const state=advance(curtains,velocity,goal,dt,preferStill.matches)
 distance+=state.distance;velocity=state.speed
 if(state.changed)updateHems()
 if(state.distance||state.changed)dirty=true
}
function loop(t){
 let dt=min(.09,(t-lastT)*.001)||0;lastT=t
 if(!document.hidden){
 advanceTrain(dt)
 if(auto&&!drag){theta+=dt*(inside?.146:.114);invalidate()}
 if(running||auto){if(!low){lower();low=true}}
 else if(low&&!drag){low=false;pixel(large())}
 if(!preferStill.matches||running){elapsed+=dt;if(t-idle>53){idle=t;dirty=true}}
 if(dirty){parts(distance,elapsed,velocity);render()}
 }
 requestAnimationFrame(loop)
}
function zoomBy(f){
 zoom=clamp(zoom*f,inside?.48:view===0?.096:.33,inside?1.29:view===0?1.42:1.64)
 lower();hideHint();invalidate()
}
function turn(dx,dy){theta-=dx*(inside?.0034:.005);phi=clamp(phi+dy*.004,inside?-1.38:view===0?.077:-.38,1.42);invalidate()}
function pan(dx,dy){
 if(inside)return
 let ratio=2*(view===0?cam.position.distanceTo(v(0,12.9,4)):radius*zoom)*Math.tan(PI*cam.fov/360)/H
 off.addScaledVector(v(1,0,0).applyQuaternion(cam.quaternion),-dx*ratio)
 off.addScaledVector(v(0,1,0).applyQuaternion(cam.quaternion),dy*ratio)
 let s=view===0?98:8;off.clamp(v(-s,-s*.25,-s),v(s,s*.35,s));invalidate()
}
function clean(force){closeMenu();
 hidden=force??!hidden;document.body.classList.toggle('hide',hidden);hideHint()
}
el('run').onclick=()=>run(!running)
el('speed').onclick=()=>{setSpeed(gear+1);if(!running)run(true)}
el('orbit').onclick=()=>setAuto(!auto)
el('reset').onclick=()=>pose(view)
el('plus').onclick=()=>zoomBy(.83);el('minus').onclick=()=>zoomBy(1.21)
el('mood').onclick=()=>setNight(!night)
el('clean').onclick=()=>clean()
el('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hint('请用浏览器全屏查看')}}
if(!document.fullscreenEnabled)el("full").style.display="none"
document.addEventListener('fullscreenchange',()=>{el('full').innerHTML=icon(document.fullscreenElement?'exit':'full')})
const touches=new Map()
let down,panMode=false,prevDist=0,lastTap=0,skipTap=false
function tdist(){let a=[...touches.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);setAuto(false)
 let x=e.clientX,y=e.clientY;touches.set(e.pointerId,{x,y});drag=true;panMode=e.button!==0||e.shiftKey;down={x,y}
 if(touches.size===1)skipTap=false
 if(touches.size>1){prevDist=tdist();skipTap=true}
}
canvas.onpointermove=e=>{
 let pt=touches.get(e.pointerId);if(!pt)return
 let dx=e.clientX-pt.x,dy=e.clientY-pt.y;pt.x=e.clientX;pt.y=e.clientY
 if(Math.hypot(pt.x-down.x,pt.y-down.y)>4)skipTap=true
 if(!skipTap)return;lower();hideHint()
 if(touches.size>1){let d=tdist();zoomBy((prevDist||1)/max(d,1));prevDist=d;if(!inside)pan(dx/2,dy/2)}
 else if(panMode&&!inside)pan(dx,dy);else turn(dx,dy)
}
const ray=new T.Raycaster()
function tap(e){
 if(hidden){clean(false);return}
 if(view===3){
 const q=v(),b=v(.89,.07,.206);lever.localToWorld(q.set(0,.385,0));toolsRig.localToWorld(b);q.project(cam);b.project(cam)
 const close=a=>Math.hypot((a.x+1)*W*.5-e.clientX,(1-a.y)*H*.5-e.clientY)<max(25,H*.072)&&a.z<1
 if(close(b)){run(false);return}
 if(close(q)){if(running)setSpeed(gear+1);run(true);return}
 }
 if(performance.now()-lastTap<380){
 if(inside){clean(true);lastTap=0;return}
 ray.setFromCamera(new T.Vector2(2*e.clientX/W-1,1-2*e.clientY/H),cam)
 const hit=ray.intersectObject(train,true).find(h=>h.object.isMesh)
 if(hit){
 let t=hit.object;while(t.parent&&t.parent!==train)t=t.parent
 if(t===lounge)select(5);else if(t===cinema)select(4);else select(3)
 }else select(view===0?1:0)
  lastTap=0
 }else lastTap=performance.now()
}
canvas.onpointerup=canvas.onpointercancel=e=>{touches.delete(e.pointerId);if(!touches.size){drag=false;if(!skipTap&&e.type==='pointerup')tap(e);if(!auto&&!running)pixel(large())}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY,-144,144)*.00138))},{passive:false})
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 if(e.key==='Escape'){if(!menu.hidden)closeMenu();else if(hidden)clean(false);else if(inside)select(0);else pose(view)}
 if(e.key===' '){e.preventDefault();if(!e.repeat)run(!running)}
 if(e.key==='h'||e.key==='H')clean()
 if(e.key==='r'||e.key==='R')pose(view)
 if(+e.key>=1&&+e.key<=7)select(+e.key-1)
 if(e.key==='+'||e.key==='=')zoomBy(.91);if(e.key==='-')zoomBy(1.1)
 if(e.key.startsWith('Arrow')){turn(e.key==='ArrowLeft'?-11:e.key==='ArrowRight'?11:0,e.key==='ArrowUp'?11:e.key==='ArrowDown'?-11:0);e.preventDefault()}
})
window.addEventListener('resize',resize)
resize();pose(0);run(false)
function openViewer(){
 if(!skyReady){requestAnimationFrame(openViewer);return}
 parts(0,0,0);render()
 el('loading').style.opacity=0
 locationName()
 if(!window.freeze)requestAnimationFrame(loop)
}
if(!window.bakeIt)openViewer()
window.test={jump,positions,stopsAt,step:advanceTrain,pose(k){pose(k);parts(distance,elapsed,velocity);render()},run,view:()=>view,setNight,scene,cam,renderer,render,train,clean,testAngle(a,p,f){theta=a;phi=p;zoom=f},ready:()=>skyReady&&el('loading').style.opacity==='0',frame(d,t,s){parts(d,t,s);render()},select,auto:setAuto,measure:()=>({view,theta,phi,zoom,distance,velocity,night,hidden})}
