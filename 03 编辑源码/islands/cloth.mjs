// Railcar coordinates are +X toward the engine. The sole driver of the free hem
// on this level test track is the actual signed change in longitudinal velocity.
// The fibre bundle above each tie and the metal fittings remain rigidly mounted.
export const buckle = .62
export const limit = .012
export function panel(id,height){
  const fullness=((id*7+2)%17)/16
  const gather=((id*11+4)%19)/18
  const length=height*(1-buckle)
  const omega=(9.6+gather*3.6)*Math.sqrt(.653/length)
  const damping=.76+.166*fullness
  return {x:0,v:0,rate:omega*damping,w:omega*Math.sqrt(1-damping*damping),
         flex: (.00146+.00091*fullness)*length/.653}
}
// Exact evolution of a damped spring for constant acceleration over h seconds.
// Changing the frame rate, pausing to look around and switching views do not
// introduce new impulses. Once settled, even very long trips do no cloth work.
function integrate(p,a,h){
 if(h<=0||(!a&&!p.x&&!p.v))return
 const equilibrium=Math.max(-limit,Math.min(limit,-p.flex*a))
 if(p.x===equilibrium&&p.v===0)return
 const r=p.x-equilibrium, v=p.v, decay=Math.exp(-p.rate*h)
 const c=Math.cos(p.w*h), sn=Math.sin(p.w*h)/p.w
 p.x=equilibrium+decay*(r*c+(v+p.rate*r)*sn)
 p.v=decay*(v*c-(p.rate*v+(p.rate*p.rate+p.w*p.w)*r)*sn)
 if(Math.abs(p.x-equilibrium)<.000002&&Math.abs(p.v)<.00002){p.x=equilibrium;p.v=0}
}
export function advance(panels,speed,goal,dt,reduced=false){
 if(!(dt>0))return {speed,distance:0,changed:false}
 const a=goal>speed?2.86:goal<speed?-4.38:0
 const ramp=a?Math.min(dt,(goal-speed)/a):0
 const next=ramp<dt?goal:speed+a*ramp
 let changed=false
 for(const p of panels){
   const before=p.x
   if(reduced){p.x=0;p.v=0}
   else {integrate(p,a,ramp);integrate(p,0,dt-ramp)}
   if(before!==p.x)changed=true
 }
 return {speed:next,distance:(speed+next)*.5*ramp+goal*(dt-ramp),changed}
}
