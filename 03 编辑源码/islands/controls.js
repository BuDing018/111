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
