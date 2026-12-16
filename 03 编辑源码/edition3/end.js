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
el('orbit').innerHTML=icon('orbit','环视')
el('mood').innerHTML=icon('moon')
const modes=[['train','全车'],['lens','车头'],['wheel','动轮'],['cab','驾驶舱'],['film','影院'],['sky','观景厅'],['balcony','尾车']]
let buttons=modes.map(([key,t],i)=>{let b=document.createElement('button');b.innerHTML=icon(key,t);b.onclick=()=>select(i);el('nav').appendChild(b);b.title=(i+1)+' · '+t;return b})
function invalidate(){dirty=true}
let hintTimer
function hint(msg,t=3400){
 clearTimeout(hintTimer);el('help').innerHTML=icon('drag')+msg;el('help').style.opacity=1
 hintTimer=setTimeout(hideHint,t)
}
function hideHint(){el('help').style.opacity=0}
let large=()=>Math.min(window.devicePixelRatio||1,2,2280/Math.max(W,H)),low=false
function pixel(vv){if(abs(vv-pixelRatio)<.012)return;pixelRatio=vv;renderer.setPixelRatio(pixelRatio);renderer.setSize(W,H,false);invalidate()}
function resize(){
 W=innerWidth;H=innerHeight;cam.aspect=W/H;pixelRatio=0;pixel(large());cam.updateProjectionMatrix();invalidate()
}
const pos=v(),up=v(0,1,0)
let theta,phi,radius,zoom=1,ft=0,off=v(),lastT=0,drag=false,transition=0,settle=0
function setAuto(on){auto=on;el('orbit').classList.toggle('enabled',on);el('orbit').setAttribute('aria-pressed',''+on);invalidate()}
function setNight(val){night=val;colorScheme(+val);el('mood').innerHTML=icon(val?'sun':'moon');el('mood').setAttribute('aria-pressed',''+val);invalidate()}
function run(on){running=!!on;el('run').innerHTML=icon(on?'stop':'play',on?'停车':'试车');el('run').classList.toggle('enabled',on);el('run').setAttribute('aria-pressed',''+on);invalidate()}
function setSpeed(k){gear=k%steps.length;el('speed').textContent=steps[gear]+'×';invalidate()}
function pose(k){
 view=k;el('brand').style.visibility=k===2?'hidden':'visible';inside=k>=3&&k<6;inCabin.value=+inside;document.body.classList.toggle('inside',inside);wayside.visible=inside;off.set(0,0,0)
 buttons.forEach((b,i)=>{b.classList.toggle('sel',k===i);b.setAttribute('aria-pressed',''+(k===i))})
 zoom=1;setAuto(false);let portrait=cam.aspect<.96
 if(k===0){pos.set(0,2.115,0);radius=21.3;theta=portrait?1.047:.679;phi=portrait?.247:.121;ft=27.5}
 if(k===1){pos.set(5.215,2.304,0);radius=10.75;theta=portrait?.818:.606;phi=.183;ft=35}
 if(k===2){pos.set(4.568,1.222,1.023);radius=6.69;theta=.137;phi=.061;ft=26}
 if(k===3){pos.set(2.445,4.244,0);theta=F;phi=-.254;ft=64}
 if(k===4){pos.set(1.289,2.406,0);theta=-F;phi=-.039;ft=69}
 if(k===6){pos.set(-5.865,1.94,0);radius=9.94;theta=-.831;phi=.302;ft=32.3}
 if(k===5){pos.set(-5.484,2.402,0);theta=-F;phi=-.075;ft=73}
 invalidate()
}
function select(k,silent=false){
 if (k===view||silent||matchMedia('(prefers-reduced-motion: reduce)').matches){clearTimeout(transition);el('curtain').style.opacity=0;pose(k);return}
 el('curtain').style.opacity=1;clearTimeout(transition)
 transition=setTimeout(()=>{pose(k);render();el('curtain').style.opacity=0
 if(k===3)hint('点击红色手柄调速 · 点击木柄停车',3200)
 else if(inside)hint('拖动环顾 · 双击可隐藏界面')
 else if(k===2)hint('点「试车」查看连杆运动')
 else hideHint()},185)
}
function viewpoint(){
 let a=cam.aspect,cy=cos(phi),dir=v(sin(theta)*cy,sin(phi),cos(theta)*cy)
 if(inside){
 cam.position.copy(pos);cam.lookAt(pos.clone().add(dir));cam.fov=min(105,(ft+max(0,1.37-a)*23)*zoom)
 }else{
 let target=pos.clone().add(off)
 let base=radius;let minimum=(view===0?8.96:view===1?4.47:view===6?3.377:2.746)
 if(view===0&&a<1){base*=1.036;minimum=(8.18*abs(cos(theta))+1.56*abs(sin(theta))+.88)*1.076}
 let f=ft*PI/360
 let fit=max(minimum/(base*Math.tan(f)*a),1)
 base*=fit
 if(view===0)target.x+=clamp(29/base,.01,1.31)*sin(theta)*cos(theta)*2*min(zoom,1)
 if(view===1)target.x+=.23*sin(2*theta)
 cam.position.copy(target).addScaledVector(dir,base*zoom)
 cam.lookAt(target);cam.fov=ft
 }
 cam.updateProjectionMatrix();sky.position.copy(cam.position);scene.fog.near=inside?29:Math.max(36,cam.position.length()+10);scene.fog.far=scene.fog.near+42
}
function render(){viewpoint();renderer.render(scene,cam);dirty=false}
function lower(){if(large()>1.2)pixel(min(1.16,large()));clearTimeout(settle);settle=setTimeout(()=>{if(!auto&&!running&&!drag)pixel(large())},450)}
const preferStill=matchMedia('(prefers-reduced-motion: reduce)')
function advanceTrain(dt){
 const state=advance(curtains,velocity,running?steps[gear]*2.82:0,dt,preferStill.matches)
 distance+=state.distance;velocity=state.speed
 if(state.changed)updateHems()
 if(state.distance||state.changed)dirty=true
}
function loop(t){
 let dt=min(.075,(t-lastT)*.001)||0;lastT=t
 if(!document.hidden){
 advanceTrain(dt)
 if(auto&&!drag){theta+=dt*(inside?.146:.114);invalidate()}
 if(running||auto){if(!low){lower();low=true}}
 else if(low&&!drag){low=false;pixel(large())}
 if(!inside||view===3){elapsed+=dt;if(t-idle>50&&!matchMedia('(prefers-reduced-motion: reduce)').matches){idle=t;dirty=true}}
 if(dirty){parts(distance,elapsed,velocity*1.34);render()}
 }
 requestAnimationFrame(loop)
}
function zoomBy(f){
 zoom=clamp(zoom*f,inside?.48:view==0?.134:.29,inside?1.34:1.68)
 lower();hideHint();invalidate()
}
function turn(dx,dy){theta-=dx*(inside?.0034:.005);phi=clamp(phi+dy*.004,inside?-1.38:-1.24,1.38);invalidate()}
function pan(dx,dy){
 let ratio=2*cam.position.distanceTo(pos)*Math.tan(PI*cam.fov/360)/H
 off.addScaledVector(v(1,0,0).applyQuaternion(cam.quaternion),-dx*ratio)
 off.addScaledVector(v(0,1,0).applyQuaternion(cam.quaternion),dy*ratio)
 off.clamp(v(-9,-4,-4),v(9,5,4));invalidate()
}
function clean(force){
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
 if(hit.point.x< -3.20)select(5)
 else if(hit.point.x<1.94)select(4)
 else if(hit.point.y<2.11)select(2)
 else if(hit.point.x<4.66)select(3)
 else select(1)
 }else pose(view)
 lastTap=0
 }else lastTap=performance.now()
}
canvas.onpointerup=canvas.onpointercancel=e=>{touches.delete(e.pointerId);if(!touches.size){drag=false;if(!skipTap&&e.type==='pointerup')tap(e);if(!auto&&!running)pixel(large())}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY,-144,144)*.00138))},{passive:false})
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 if(e.key==='Escape'){if(hidden)clean(false);else if(inside)select(0);else pose(view)}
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
 hint(W>750?'拖动旋转　·　滚轮缩放　·　双击车厢进入':'拖动旋转　·　双指缩放　·　双击车厢进入',5400)
 if(!window.freeze)requestAnimationFrame(loop)
}
if(!window.bakeIt)openViewer()
window.test={step:advanceTrain,pose(k){pose(k);parts(distance,elapsed,velocity);render()},run,view:()=>view,setNight,scene,cam,renderer,render,train,clean,testAngle(a,p,f){theta=a;phi=p;zoom=f},ready:()=>skyReady&&el('loading').style.opacity==='0',frame(d,t,s){parts(d,t,s);render()},select,auto:setAuto,measure:()=>({view,theta,phi,zoom,distance,velocity,night,hidden})}
