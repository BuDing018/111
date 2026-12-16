import * as T from 'three'
const v=(...a)=>new T.Vector3(...a)
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
export const up=v(0,1,0)
const path=[],mark={},sub=160
let sum=0
function start(x,z){path.push({x,z,s:0});mark.home=0}
function cubic(name,ax,az,bx,bz,x,z){
 let p=path.at(-1)
 for(let j=1;j<=sub;j++){
  const t=j/sub,u=1-t,blend=(a,b,c,d)=>a*u**3+3*b*u*u*t+3*c*u*t*t+d*t**3
  let X=blend(p.x,ax,bx,x),Z=blend(p.z,az,bz,z),a=path.at(-1)
  sum+=Math.hypot(X-a.x,Z-a.z);path.push({x:X,z:Z,s:sum})
 }
 mark[name]=sum
}
start(-33,37)
cubic('strait',-16,37,-8,32,1,25)
cubic('cove',15,14,22,-1,35,-1)
cubic('turn',42.3,-1,47,4.7,47,11)
cubic('crest',47,18.8,39,24,28,24)
cubic('cross',12,24,-1,9,-17,9)
cubic('bore',-21,9,-27,9,-31,9)
cubic('cape',-38,9,-43,3,-43,-3.8)
cubic('arches',-43,-12,-36,-18,-25,-18)
cubic('platform',-14,-18,-8,-18,5,-18)
cubic('summit',19,-18,25,-31,39,-31)
cubic('rim',51,-31,61,-28,61,-14)
cubic('foot',61,-1,61,10,61,23)
cubic('bay',61,34,54,39,43,41)
cubic('beach',10,47,-24,56,-43,56)
cubic('point',-49,56,-53,52,-53,46.5)
cubic('light',-53,41,-49,37,-43,37)
cubic('end',-39,37,-36,37,-33,37)
const stops=[[0,3],[mark.strait-25,3],[mark.cove,11],[mark.turn,12.2],[mark.crest,14],[mark.cross,17],[mark.bore,17],[mark.arches+5,22.2],[mark.platform,22.2],[mark.summit-5,32],[mark.rim-3,32],[mark.foot+1,3],[sum,3]]
function alt(d){
 for(let i=1;i<stops.length;i++)if(d<=stops[i][0]){
  const [a,y]=stops[i-1],[b,h]=stops[i];return y+(h-y)*ease((d-a)/(b-a))
 }
 return 3
}
let L=0
for(let [i,k] of path.entries()){
 k.p=v(k.x,alt(k.s),k.z)
 if(i)L+=k.p.distanceTo(path[i-1].p)
 k.len=L
}
export const length=L,markers={}
for(let [name,d] of Object.entries(mark))markers[name]=path.find(q=>q.s===d).len
export const stopsAt={start:0,water:markers.cove+3,passage:markers.bore-7,station:markers.platform-8,gate:markers.platform+7,top:markers.summit-5,drop:markers.rim-4,clear:markers.foot+2}
export const wrap=d=>((d%L)+L)%L
function interpolate(d){
 d=wrap(d)
 let lo=0,hi=path.length-1
 while(lo+1<hi){const k=lo+hi>>1;if(path[k].len<=d)lo=k;else hi=k}
 let a=path[lo],b=path[hi];return a.p.clone().lerp(b.p,(d-a.len)/(b.len-a.len))
}
const N=8192,pts=Array.from({length:N},(_,i)=>interpolate(L*i/N))
export const point=d=>{let t=wrap(d)*N/L,i=t|0;return pts[i%N].clone().lerp(pts[(i+1)%N],t-i)}
export function frame(d,front=.48,rear=front){
 const A=point(d-rear),B=point(d+front),x=B.clone().sub(A).normalize()
 const z=x.clone().cross(up).normalize(),y=z.clone().cross(x).normalize()
 const p=point(d),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 return {p,q,x,y,z,A,B}
}
export const offset=(f,x=0,y=0,z=0)=>f.p.clone().addScaledVector(f.x,x).addScaledVector(f.y,y).addScaledVector(f.z,z)
export const cars=[{center:5.04,mid:3.12,axle:1.975},{center:-1.05,mid:0,axle:1.606},{center:-6.52,mid:0,axle:1.355}]
function body(d,i){
 const car=cars[i],s=d+car.center,f=frame(s,car.axle)
 f.actual=d;f.p=f.A.clone().lerp(f.B,.5)
 f.base=offset(f,-car.mid,.015,0)
 return f
}
export function speedAt(d){
 const a=wrap(d),m=markers
 const step=(i,j)=>ease((a-i)/(j-i))
 return 5.65-.94*(step(m.strait,m.cove)-step(m.turn,m.crest))-.79*(step(m.cross,m.bore)-step(m.cape,m.arches))-
  2.86*(step(m.arches,m.platform-12)-step(m.platform-5,m.platform+7))-3.8*(step(m.summit-14,m.rim-6)-step(m.rim-5,m.rim+22))+
  6.4*(step(m.rim-2,m.rim+25)-step(m.foot-13,m.foot+15))-1.35*(step(m.beach-16,m.beach)-step(m.point,m.light))
}

// Position trailing axles along their own rail chords. A common separating
// plane between car ends bounds roof overhang in a sag and on tight bends.
export function trainFrame(d,i){
 if(i===0)return body(d,0)
 const leader=trainFrame(d,i-1)
 let s=leader.actual,trail=body(s,i)
 for(let j=0;j<6;j++){
   const u=leader.x.clone().add(trail.x).normalize()
   const ay=leader.y.dot(u),by=trail.y.dot(u)
   const clearance=leader.base.clone().sub(trail.base).dot(u)+(i===1?-.185:-2.36)*leader.x.dot(u)-(i===1?2.36:2.08)*trail.x.dot(u)
      +Math.min(.8*ay,(i===1?4.83:4.24)*ay)-Math.max(.8*by,(i===1?4.24:3.84)*by)-1.41*(Math.abs(leader.z.dot(u))+Math.abs(trail.z.dot(u)))
   if(clearance>.203)break
   s-=(.208-clearance)*1.018;trail=body(s,i)
 }
 return trail
}
