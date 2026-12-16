import {panel,advance,buckle} from './cloth.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import glyph from './letters.json'
const PI=Math.PI,U=2*PI,F=PI/2,{sin,cos,pow,sqrt,abs,max,min,atan2}=Math,v=(...a)=>new T.Vector3(...a),clamp=(x,a,b)=>max(a,min(x,b)),el=id=>document.getElementById(id)
let seed=825
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
const canvas=el('train'), renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
const scene=new T.Scene(), cam=new T.PerspectiveCamera(35,1,.046,1800)
const VY=v(0,1,0)
const mat=(name,color,metalness=0,roughness=.45,params={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,...params})
const gold=mat('Polished brass',0xffb95e,.79,.218),honey=mat('Heliogravure',0xffcf7e,.75,.265), bronze=mat('Burnished copper',0xa25723,.74,.34), cherry=mat('Carmine enamel',0x9b0819,.37,.22),red=mat('Vermilion',0xc82324,.32,.22), ox=mat('Bordeaux',0x590c16,.27,.35), blue=mat('Petrol lacquer',0x043141,.48,.164),teal=mat('Malachite',0x0c4c52,.42,.24),dark=mat('Blue iron',0x0f1c27,.53,.36),black=mat('Rubber',0x15131a,.14,.64),steel=mat('Gunmetal',0x43515a,.73,.32), nickel=mat('Nickel',0xdee2df,.78,.235),ivory=mat('Bone porcelain',0xffdfa4,.12,.35),silk=mat('Shantung',0xffe2ac,.03,.76), leather=mat('Oxblood mohair',0x660616,.03,.9), seat=mat('Marine velvet',0x13515a,.04,.8),velvet=mat('Curtain',0x840316,.02,.70,{side:T.DoubleSide}),stem=mat('Stem',0x473115), glass=mat('Observation glass',0x89cced,.08,.12,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide,envMapIntensity:2.8}),glow=mat('Amber',0xe89839,.19,.28,{emissive:0xff9a29,emissiveIntensity:2.2}),shine=mat('Filament',0xffecc5,.15,.28,{emissive:0xffcb6e,emissiveIntensity:4}),ruby=mat('Ruby',0xeb2515,.2,.25,{emissive:0xf10d02,emissiveIntensity:1.1})
glass.forceSinglePass=true
function tex(w,h,cb){let c=document.createElement('canvas');c.width=w;c.height=h;cb(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const woodGrain=tex(1024,256,(ctx,w,h)=>{
ctx.fillStyle='#85462a';ctx.fillRect(0,0,w,h);for(let i=0;i<1700;i++){let y=rnd()*h;ctx.beginPath();for(let j=0;j<=128;j++){let x=j*8;ctx.lineTo(x,y+3*sin(x*.012+y*.08)+2*sin(x*.041+y*.12)+.8*rnd())}ctx.strokeStyle=rnd()>.4?'#30111030':'#f3a44d2c';ctx.lineWidth=rnd()*1.8;ctx.stroke()}})
const wood=mat('Walnut',0xcfc6b1,.14,.37,{map:woodGrain}),oak=mat('Mahogany',0x561808,.31,.28)

// The dome is a continuous, clear exterior shell. The reflected cloud panorama
// stays in world space when the visitor moves around it.
const lightMode={value:0},inCabin={value:0},glassMap={value:null}
const optical=new T.ShaderMaterial({
 name:'Sky crystal',transparent:true,side:T.DoubleSide,depthWrite:false,
 uniforms:{air:glassMap,dusk:lightMode,interior:inCabin},
 vertexShader:`
 varying vec3 worldPos,worldNormal;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 worldPos=p.xyz;
 worldNormal=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:`
 varying vec3 worldPos,worldNormal;
 uniform sampler2D air;
 uniform float dusk,interior;
 float band(float u,float lo,float hi,float blur){
 return smoothstep(lo-blur,lo+blur,u)*(1.-smoothstep(hi-blur,hi+blur,u));
 }
 void main(){
 vec3 n=normalize(worldNormal);
 vec3 eye=normalize(cameraPosition-worldPos);
 float f=dot(eye,n);
 if((interior<.5 && f<-.001)||(interior>.5 && f>.001))discard;
 float a=abs(f);float fresnel=pow(1.-a,3.);
 vec3 R=reflect(-eye,n);
 vec2 uv=vec2(atan(R.z,R.x)*.159154943+.5,asin(clamp(R.y,-1.,1.))*.318309886+.5);
 vec3 env=texture2D(air,uv).rgb;
 float t=R.y-.19*R.x;
 float strip=band(t,.32,.42,.036)*.64+band(t,.263,.274,.012)*.28+band(t,.83,.96,.1)*.53;
 float x=worldPos.x+.33*worldPos.y-.16*worldPos.z;
 float ghost=band(x,-6.52,-6.29,.076)+band(x,-6.21,-6.15,.04)*.5+band(x,-4.13,-3.88,.041);
 float disc=pow(max(0.,dot(R,normalize(vec3(-.73,.55,.49)))),240.);
 float dome=smoothstep(2.35,3.64,worldPos.y);
 float sideGleam=band(worldPos.z+.4*worldPos.y,1.64,1.918,.052)+.4*band(worldPos.z+.4*worldPos.y,1.517,1.575,.025);
 float flare=strip*.691+ghost*.159+disc+sideGleam*.26*smoothstep(.88,.998,abs(n.x));
 vec3 cold=mix(vec3(.087,.32,.421),vec3(.18,.465,.62),dome);
 vec3 color=mix(cold,env,.28+.58*fresnel)+vec3(.68,.734,.767)*flare;
 color=mix(color,color*vec3(.33,.5,.78),dusk*.82);
 float alpha=.197+.118*dome+.59*fresnel+flare*.423;
 if(interior>.5){alpha=(.044+.128*fresnel+.074*strip)*(.55+.45*dome);color=vec3(.92,.76,.58);}
 gl_FragColor=vec4(color,clamp(alpha,.028,.864));
 }`})
optical.forceSinglePass=true
// Textile weave and a separate micro relief channel, generated in linear space.
function weaveMap(relief=false){
 let orig=seed
 let map=tex(256,256,(c,w,h)=>{
  let b=c.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   let x=i%w,y=i>>8;let a=Math.sin(PI*(x+y)/4),e=Math.sin(PI*(x-y)/2)
   let k=clamp((relief?128:216)+(a*9+e*6+(rnd()-.5)*38)*(relief?2.1:1),0,255)
   for(let j=0;j<3;j++)b.data[4*i+j]=k
   b.data[4*i+3]=255
  }
  c.putImageData(b,0,0)
 })
 seed=orig
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2,2);if(relief)map.colorSpace=T.NoColorSpace
 return map
}
let weave=weaveMap(),clothRelief=weaveMap(true)
function pile(label,color,trim,rough=.82){
 return new T.MeshPhysicalMaterial({name:label,color,map:weave,roughness:rough,metalness:0,bumpMap:clothRelief,bumpScale:.00078,sheen:.68,sheenRoughness:.63,sheenColor:new T.Color(trim),side:T.DoubleSide})
}
const wine=pile('Merlot velvet',0x871734,0xc84646),emerald=pile('Petrol velvet',0x09494e,0x4bad9b),russet=pile('Coral mohair',0xb33224,0xed9265),flax=pile('Champagne linen',0xf9d6a3,0xffdf9a),drapeMat=pile('Opera velour',0x871523,0xd7322d)
const jute=mat('Braided silk',0xc59a57,.25,.534),edging=mat('Wine piping',0xb84f36,.134,.478), forest=mat('Inlaid door',0x0d292e,.22,.33)
const lacquer=(m,amount=.72,rough=.169)=>new T.MeshPhysicalMaterial({name:m.name,color:m.color,roughness:m.roughness+.045,metalness:m.metalness*.56,clearcoat:amount,clearcoatRoughness:rough})
const finishes=new Map([[cherry,lacquer(cherry)],[blue,lacquer(blue)],[teal,lacquer(teal)],[red,lacquer(red)],[ox,lacquer(ox,.55,.213)],[oak,lacquer(oak,.36,.28)],[ivory,lacquer(ivory,.46,.24)]])
function noiseMap(seed0){
 let orig=seed;seed=seed0
 let m=tex(512,512,(c,w,h)=>{
  let a=c.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   let y=i>>9,x=i%512,k= .46*sin(.42*y)+.22*sin(13*y)+.13*sin(17*y+.012*x)+.47*rnd()
   a.data[i*4]=127;a.data[i*4+1]=204+28*k+18*rnd();a.data[i*4+2]=246+6*rnd();a.data[i*4+3]=255
  }c.putImageData(a,0,0)
 })
 m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.NoColorSpace;seed=orig;return m
}
const brushed=noiseMap(93)
for(let a of [gold,honey,bronze,nickel,steel]){a.roughnessMap=brushed;a.roughness*=1.205}
gold.color.set(0xdca454);gold.metalness=.875
bronze.color.set(0xb06b37);honey.color.set(0xffdc9b)
let fascia=mat('Aged brass',0xba7a3c,.86,.29,{roughnessMap:brushed})
const glint=mat('Copper foil',0xc98c4d,.72,.44)
const lampSilk=mat('Silk lantern',0xffe4b0,0,.71,{side:T.DoubleSide,emissive:0xf9973d,emissiveIntensity:1.16,
 map:tex(512,256,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#bd7951');g.addColorStop(.24,'#ffe79d');g.addColorStop(.61,'#ffefcf');g.addColorStop(1,'#e49958')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#a8672933';for(let x=0;x<w;x+=16)c.fillRect(x,0,4,h)
 })})
const carpet=mat('Axminster',0xffffff,.013,.93,{map:tex(512,2048,(c,w,h)=>{
 c.fillStyle='#651428';c.fillRect(0,0,w,h)
 for(let [n,line,col]of [[9,4,'#a67840'],[16,1,'#f1b877'],[32,12,'#2a3139'],[48,3,'#c89754'],[54,1,'#d9a869']]){
 c.beginPath();c.strokeStyle=col;c.lineWidth=line;c.rect(n,n,w-2*n,h-2*n);c.stroke()}
 for(let y=32;y<2048;y+=32)for(let x of [32,480]){c.fillStyle='#e5ac6b';Star(c,x,y,8)}
 for(let y=128;y<2048;y+=128)for(let x=128;x<=384;x+=128){
 c.save();c.translate(x,y);c.rotate(PI*.25)
 c.strokeStyle='#c88e5466';c.lineWidth=2;c.strokeRect(-36,-36,72,72);c.strokeStyle='#b4834255';c.strokeRect(-28,-28,56,56)
 c.restore();c.fillStyle=(x==256?'#bd935c':'#b65c44');Star(c,x,y,x==256?18:9)
 }
}),bumpMap:clothRelief,bumpScale:.001})
const mahoganyMap=tex(1024,512,(c,w,h)=>{
 let os=seed;seed=4293
 let a=c.createImageData(w,h)
 for(let i=0;i<w*h;i++){
  let x=i%w,y=(i>>10)
  let t=y+4*sin(.012*x+y*.023)+1.13*sin(.022*x+.097*y)+.16*sin(x*.109)
  let ring=sin(.28*t)+.66*sin(.72*t)+.44*sin(1.8*t+.002*x)
  let f=1+ring*.078+sin(t*.096)*.08+sin(t*4.51)*.026+(rnd()-.5)*.145
  a.data[4*i]=129*f;a.data[4*i+1]=64*f;a.data[4*i+2]=34*f;a.data[4*i+3]=255
 }
 c.putImageData(a,0,0);seed=os
})
const walnut=new T.MeshPhysicalMaterial({name:'French polish',map:mahoganyMap,color:0xe9bc9f,roughness:.491,metalness:.055,clearcoat:.266,clearcoatRoughness:.354})
const rosewood=walnut.clone();rosewood.name='Rosewood';rosewood.color.set(0xbf9983)
finishes.set(wood,walnut)
function swapFinishes(p){
 p.traverse(o=>{if(!o.isMesh)return
 if(finishes.has(o.material))o.material=finishes.get(o.material)
 if(o.material===glass){o.renderOrder=6;o.material=optical;o.castShadow=false;o.receiveShadow=false}
 })
}

function Star(ctx,x,y,r){ctx.beginPath();for(let i=0;i<8;i++){let a=i*PI/4,b=i%2?r*.23:r;ctx.lineTo(x+cos(a)*b,y+sin(a)*b)}ctx.closePath();ctx.fill()}
function letters(ctx,sz,x,y,n,col){
 ctx.fillStyle=col
 for(let i=0;i<n;i++){ctx.save();ctx.translate(x+sz*.83*i,y);ctx.scale(sz*.00067,-sz*.001);ctx.fill(new Path2D(glyph[i]));ctx.restore()}
 ctx.save();ctx.translate(x,y);ctx.scale(sz,sz);ctx.beginPath();ctx.moveTo(.09,-.025);ctx.bezierCurveTo(.75,.24,1.36,.2,1.55,-.075);ctx.bezierCurveTo(1.3,.21,.7,.27,.09,.01);ctx.fill();ctx.fillStyle='#d63522';Star(ctx,1.55,-.084,.068);ctx.restore()
}
function logoPaint(col){let c=el('logo'),ctx=c.getContext('2d');ctx.clearRect(0,0,600,300);letters(ctx,232,28,211,3,col)}
const nameplate=mat('逐帧 · 签名',0xffffff,.12,.35,{map:tex(1024,340,(ctx,w,h)=>{ctx.fillStyle='#ffe2af';ctx.fillRect(0,0,w,h);letters(ctx,259,305,249,2,'#071f2d')})})
const group=(p,name,x=0,y=0,z=0)=>{let g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
function obj(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!m.transparent;p.add(o);return o}
const gc=new Map()
function geo(k,f){if(!gc.has(k))gc.set(k,f());return gc.get(k)}
function box(p,m,x,y,z,w,h,d,b=0,ns=1){
 let g=geo(['b',w,h,d,b,ns].join(),()=>b?new RoundedBoxGeometry(w,h,d,ns,b):new T.BoxGeometry(w,h,d))
 return obj(p,g,m,x,y,z)}
function axis(o,a){if(a=='z')o.rotation.x=F;if(a=='x')o.rotation.z=-F;return o}
function cyl(p,m,x,y,z,r,h,a='y',n=32,rt=r){return axis(obj(p,geo(['c',n,r,h,rt].join(),()=>new T.CylinderGeometry(rt,r,h,n)),m,x,y,z),a)}
function ball(p,m,x,y,z,rx,ry=rx,rz=rx,n=16){let o=obj(p,geo('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.66))),m,x,y,z);o.scale.set(rx,ry,rz);return o}
function ring(p,m,x,y,z,r,t,a='z',n=40){let o=obj(p,geo(['r',r,t,n].join(),()=>new T.TorusGeometry(r,t,8,n)),m,x,y,z);if(a=='x')o.rotation.y=F;if(a=='y')o.rotation.x=F;return o}
function rod(p,m,a,b,r,n=12){let t=v(...a),s=v(...b),q=t.clone().add(s).multiplyScalar(.5),d=s.sub(t);let o=cyl(p,m,...q,r,d.length(),'y',n);o.quaternion.setFromUnitVectors(VY,d.normalize());return o}
function wire(p,m,pts,r,segments=24,closed=false){let path=new T.CatmullRomCurve3(pts.map(e=>v(...e)),closed);return obj(p,new T.TubeGeometry(path,segments,r,8,closed),m)}
function spin(p,m,x,y,z,arr,a='y',n=48){return axis(obj(p,new T.LatheGeometry(arr.map(([u,w])=>new T.Vector2(u,w)),n),m,x,y,z),a)}
function extrude(p,m,shape,x,y,z,d,b=0,curveSegments=14){
 let ge=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:b>0,bevelSegments:2,bevelThickness:b,bevelSize:b,curveSegments});ge.translate(0,0,-d/2);return obj(p,ge,m,x,y,z)}
function quad(p,m,x,y,z,w,h,yaw=0){let o=obj(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=yaw;return o}
const sides=[-1,1]
function star(p,x,y,z,r,rot=0){
 let f=new T.Shape;for(let i=0;i<8;i++){let a=i*PI/4,k=i%2?r*.29:r;f[i?'lineTo':'moveTo'](cos(a)*k,sin(a)*k)}f.closePath();let o=extrude(p,gold,f,x,y,z,.013,.009);o.rotation.y=rot;return o}
// Static parts are merged per finish to keep the viewer light.
function batch(p){
 let bucket=new Map();for(let o of p.children.slice()){if(!o.isMesh||o.userData.live)continue
 let m=o.material;if(!bucket.has(m))bucket.set(m,[]);let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();o.updateMatrix();g.applyMatrix4(o.matrix)
 bucket.get(m).push(g);p.remove(o)}
 for(let [m,gs] of bucket){let g=mergeGeometries(gs);let o=obj(p,g,m);o.name=m.name;gs.forEach(t=>t.dispose())}
}
const train=group(scene,'逐帧号 · 蒸汽电影列车'),engine=group(train,'01 蒸汽机车',2.18),cinema=group(train,'02 影院客车',-.67),lounge=group(train,'03 车尾观景厅',-5.50)
const wheels=[],rods=[],needles=[],curtains=[],lightSources=[]
function studs(p,x,y,z,w,h,sz=.026){for(let a of sides)for(let b of sides)ball(p,honey,x+a*w/2,y+b*h/2,z,sz,sz,sz*.74,10)}
function frame(p,x,y,z,w,h,m,side){
 let yo=z+side*.032
 box(p,gold,x,y,z,w,h,.056,.026);box(p,bronze,x,y,yo,w-.055,h-.055,.022,.01);box(p,m,x,y,yo+side*.017,w-.092,h-.092,.023,.01)
 studs(p,x,y,yo+side*.029,w-.131,h-.134,.021)
}
function archPath(w,h,rad=w/2){
 let h2=h-rad,sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(-w/2,h2)
 sh.bezierCurveTo(-w/2,h2+rad*.57,-w*.28,h,w*0,h);sh.bezierCurveTo(w*.28,h,w/2,h2+rad*.57,w/2,h2);sh.lineTo(w/2,0);sh.closePath();return sh}
function wall(p,m,w,h,z,windows){
 let sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h);sh.lineTo(-w/2,h);sh.closePath()
 for(const [x,y,ww,hh,r] of windows){
 let a=archPath(ww,hh,r),arr=a.getPoints(14);let c=new T.Path(arr.map(q=>new T.Vector2(q.x+x,q.y+y)))
 sh.holes.push(c)
 let q=obj(p,new T.ShapeGeometry(a),glass,x,y,z)
 for(let s of sides){
 let t=z+s*.052;box(p,gold,x,y,t,ww+.045,.056,.06,.017)
 rod(p,gold,[x-ww/2,y,t],[x-ww/2,y+hh-r,t],.027)
 rod(p,gold,[x+ww/2,y,t],[x+ww/2,y+hh-r,t],.027)
 wire(p,honey,Array.from({length:21},(_,i)=>[x+ww/2*cos(PI*i/20),y+hh-r+r*sin(PI*i/20),t]),.027,26)
 }}
 extrude(p,m,sh,0,0,z,.082,.009)
}
function roof(p,x,y,len,half,lift,m){
 let sh=new T.Shape(),coords=[]
 for(let i=0;i<=28;i++){let x0=(i/14-1)*half,Y=(1-(x0/half)**2)*lift;coords.push([x0,Y]);sh[i?'lineTo':'moveTo'](x0,Y)}
 for(let [a,b]of coords.slice().reverse())sh.lineTo(a,b-.105);sh.closePath()
 let t=new T.Shape();t.moveTo(-half*.842,-.024);t.lineTo(-half*.842,-.024);t.lineTo(half*.842,-.024)
 for(let i=24;i>=4;i--){t.lineTo(coords[i][0],coords[i][1]-.084)}t.closePath()
 if(lift>.182){for(let k of sides){let g=extrude(p,m,t,x+k*(len/2-(lift>.25?.223:.125)),y,0,.072,.008);g.rotation.y=F}}
 let r=extrude(p,m,sh,x,y,0,len,.038);r.rotation.y=F
 for(let s of sides){wire(p,gold,coords.map(([a,b])=>[x+s*(len/2+.039),y+b-.058,a]),.032,32);rod(p,gold,[x-len/2,y-.06,s*(half+.034)],[x+len/2,y-.06,s*(half+.034)],.032)}
}
const reelGold=gold.clone();reelGold.name='Spun brass';reelGold.roughness=.288
function drawWheel(parent,x,r,sign,reel=false){
 let z=sign*1.125;let gr=group(parent,(reel?'胶片动轮 ':'走行轮 ')+(sign>0?'R':'L')+x,x,r,z);wheels.push({gr,r,sign,reel})
 if(reel){
 const sh=new T.Shape();sh.absarc(0,0,.942,0,U,false);
 for(let i=0;i<5;i++){let a=U*i/5+F,u=.57*cos(a),w=.57*sin(a),hole=new T.Path;hole.absarc(u,w,.218,0,U,true);sh.holes.push(hole);ring(gr,honey,u,w,.084*sign,.229,.012,'z',24)}
 extrude(gr,reelGold,sh,0,0,0,.136,.014,16);
 cyl(gr,black,0,0,-.086*sign,.961,.025,'z',64)
 for(let j=0;j<8;j++)ring(gr,j%3?steel:bronze,0,0,-.07*sign,.358+j*.057,.005,'z',60)
 for(let j=0;j<36;j++){let a=j*U/36;let g=box(gr,bronze,.755*cos(a),.755*sin(a),-.064*sign,.021,.057,.007);g.rotation.z=a}
 ring(gr,gold,0,0,0,.967,.053,'z',80);ring(gr,honey,0,0,.079*sign,.926,.028,'z',80)
 ring(gr,bronze,0,0,.08*sign,.884,.009,'z',80)
 cyl(gr,gold,0,0,.088*sign,.24,.05,'z');ring(gr,honey,0,0,.112*sign,.211,.019)
 cyl(gr,bronze,0,0,.132*sign,.146,.064,'z');ball(gr,cherry,0,0,.154*sign,.117,.117,.048,24)
 for(let j=0;j<10;j++){let a=j*U/10;ball(gr,bronze,.182*cos(a),.182*sin(a),.142*sign,.019,.019,.021,8)}
 for(let d of [0,1])box(gr,d?gold:bronze,0,-.245,(d?.142:.108)*sign,.174,.258,.047,.02)
 cyl(gr,honey,0,-.34,.184*sign,.115,.13,'z')
 }else{
 cyl(gr,steel,0,0,0,r,.16,'z',40);cyl(gr,black,0,0,.086*sign,r*.79,.02,'z')
 ring(gr,gold,0,0,.106*sign,r*.805,r*.055,'z',32)
 for(let j=0;j<10;j++){let a=j*U/10;let o=box(gr,bronze,.479*r*cos(a),.479*r*sin(a),.106*sign,.62*r,.083*r,.04);o.rotation.z=a}
 cyl(gr,gold,0,0,.124*sign,r*.305,.07,'z',20);cyl(gr,steel,0,0,.167*sign,r*.17,.035,'z',12)}
 batch(gr)
}
function axle(p,x,r,reel=false){
 cyl(p,steel,x,r,0,.086,2.26,'z',20)
 for(let s of sides)drawWheel(p,x,r,s,reel)
}
function motion(){
 axle(engine,1.23,1.02,true);axle(engine,3.57,1.02,true);axle(engine,5.18,.445)
 for(let s of sides){
 let pivot=group(engine,'偏心连杆 '+s,1.23,1.02,s*1.39);rods.push({pivot,s})
 box(pivot,nickel,1.17,0,0,2.34,.14,.09,.029);box(pivot,steel,1.17,0,s*.046,1.88,.039,.008)
 for(let x of [0,2.34]){
 cyl(pivot,nickel,x,0,0,.143,.122,'z');ring(pivot,gold,x,0,s*.064,.098,.019)
 cyl(pivot,bronze,x,0,s*.082,.064,.052,'z',6);cyl(pivot,steel,x,0,s*.114,.028,.016,'z',12)}
 batch(pivot)}
}
function move(d,locs){
 for(let {gr,r,sign,reel} of wheels)gr.rotation.z=-(locs?locs[gr.parent===cinema?1:gr.parent===lounge?2:0].actual:d)/r+(reel&&sign<0?F:0)
 for(let {pivot,s} of rods){let a=-d/1.02+(s<0?F:0);pivot.position.x=1.23+.34*sin(a);pivot.position.y=1.02-.34*cos(a)}}
function coupler(p,x,y){
 box(p,steel,x,y,0,.711,.134,.26,.045);for(let k of [-.15,0,.15])cyl(p,k?bronze:gold,x+k,y,0,.148,.082,'x');cyl(p,dark,x,y,0,.066,.23)
}
function locomotive(){
 let p=engine
 motion()
 box(p,dark,1.21,1.923,0,2.361,.431,1.881,.037);box(p,dark,2.74,1.14,0,5.3,.48,1.865,.065);box(p,black,1.8,1.51,0,3.43,.8,1.7,.06)
 for(let s of sides){
 box(p,steel,1.92,.822,s*.903,3.5,.28,.11,.045)
 box(p,bronze,2.3,1.306,s*.955,4.38,.09,.055,.017)
 box(p,ox,3.51,1.675,s*.807,3.7,.177,.17,.035)
 for(let i=0;i<9;i++)ball(p,gold,2.1+i*.34,1.305,s*.99,.022)
 box(p,steel,5.16,.804,s*.887,.36,.586,.29,.038)
 box(p,black,5.14,1.158,s*.9,1.07,.216,.23,.03)
 for(let k=0;k<4;k++)box(p,bronze,5.16,.82+k*.056,s*1.05,.51-k*.065,.031,.046,.012)}
 let cy=2.32
 cyl(p,blue,3.94,cy,0,.934,3.28,'x',80)
 for(let x of [2.51,3.5,4.54,5.51]){
 cyl(p,gold,x,cy,0,.95,.091,'x',80)
 for(let a of sides)ring(p,honey,x+a*.045,cy,0,.952,.011,'x',80)}
 // Door of the lamphouse
 cyl(p,dark,5.59,cy,0,.942,.186,'x',80)
 cyl(p,blue,5.699,cy,0,.879,.048,'x',80);ring(p,gold,5.704,cy,0,.915,.039,'x',80)
 for(let i=0;i<24;i++){let a=i*U/24;ball(p,bronze,5.728,cy+.85*cos(a),.85*sin(a),.025,.026,.026,10)}
 star(p,5.74,1.59,0,.102,F)
 let l=cy+.072
 spin(p,gold,5.72,l,0,[[.676,0],[.703,.045],[.702,.083],[.62,.115],[.618,.23],[.67,.244],[.667,.304],[.595,.333],[.556,.321],[.54,.28]],'x',72)
 cyl(p,dark,5.914,l,0,.63,.106,'x',72)
 for(let i=0;i<92;i++){let t=i*U/92;let o=box(p,bronze,5.908,l+.633*cos(t),.633*sin(t),.1,.026,.02);o.rotation.x=t}
 ring(p,honey,6.033,l,0,.627,.025,'x',80)
 cyl(p,bronze,5.973,l,0,.544,.047,'x',72);ring(p,gold,6.008,l,0,.51,.019,'x',80)
 ball(p,glow,6.014,l,0,.116,.482,.482,48)
 for(let i=0;i<72;i++){let a=i*U/72;rod(p,gold,[6.084,l+.432*cos(a),.432*sin(a)],[6.137,l+.181*cos(a),.181*sin(a)],.006,5)}
 ring(p,honey,6.106,l,0,.249,.014,'x',52);ring(p,ivory,6.122,l,0,.201,.01,'x')
 ball(p,shine,6.128,l,0,.074,.173,.173,32);lightSources.push([p,[6.209,l,0],1.326])
 // cast, flared smokestack and brass dome
 const stack=5.094;let body=p;p=group(body,'喇叭烟囱',0,.426,0);p.scale.y=.864
 spin(p,blue,stack,3.16,0,[[.391,0],[.396,.063],[.29,.12],[.257,.19],[.263,.424],[.38,.765],[.416,.803],[.412,.84],[.327,.84],[.219,.428],[.209,.18]],'y',64)
 cyl(p,black,stack,3.578,0,.219,.02)
 cyl(p,blue,stack,3.26,0,.301,.109);cyl(p,gold,stack,3.888,0,.366,.058);cyl(p,black,stack,3.92,0,.329,.011)
 
 for(let [y,r,h]of [[3.26,.37,.044],[3.365,.278,.04],[3.87,.396,.035],[3.965,.444,.09]]){
 if(y>3.9)spin(p,gold,stack,y,0,[[.4,-.06],[r,-.043],[r,.033],[.426,.055],[.334,.055],[.334,-.047]],'y',60)
 else cyl(p,gold,stack,y,0,r,h)}
 ring(p,honey,stack,4.011,0,.41,.012,'y',60)
 batch(p);p=body;let dome=3.105
 spin(p,gold,dome,3.128,0,[[.348,0],[.358,.112],[.315,.144],[.314,.283],[.304,.353],[.269,.424],[.215,.473],[.14,.502],[.046,.517],[.001,.518]])
 ring(p,honey,dome,3.287,0,.327,.024,'y')
 cyl(p,bronze,dome,3.664,0,.073,.091);ball(p,gold,dome,3.719,0,.086,.043,.086)
 cyl(p,gold,2.795,3.395,-.409,.054,.48);cyl(p,gold,2.795,3.586,-.409,.081,.188);cyl(p,honey,2.795,3.686,-.409,.09,.04)
 for(let s of sides){
 rod(p,bronze,[2.39,2.407,.994*s],[5.367,2.407,.994*s],.017)
 for(let x of [2.64,3.56,4.64,5.304]){cyl(p,gold,x,2.407,.97*s,.033,.097,'z',12);ball(p,gold,x,2.407,1.005*s,.039)}
 wire(p,bronze,[[4.56,1.91,.803*s],[4.76,1.864,.872*s],[4.97,1.41,.948*s],[5.34,1.32,.92*s]],.042)}
 for(let s of sides){
 box(p,ox,3.9,1.518,s*.781,3.655,.249,.29,.066)
 box(p,bronze,3.981,1.462,s*.922,3.361,.052,.051,.019)
 }
 box(p,red,5.664,1.194,0,.302,.392,2.536,.055,2)
 box(p,bronze,5.65,1.003,0,.302,.05,2.45,.016)
 for(let s of sides){
 cyl(p,gold,5.824,1.19,s*.86,.175,.099,'x');cyl(p,dark,5.999,1.19,s*.86,.113,.29,'x')
 cyl(p,gold,6.098,1.19,s*.86,.207,.061,'x');cyl(p,dark,6.154,1.19,s*.86,.217,.069,'x');ball(p,steel,6.19,1.19,s*.86,.038,.202,.202)
 for(let z of [.22,.56,1.1])ball(p,gold,5.827,1.194,z*s,.033)}
 for(let j=-7;j<=7;j++){
 let k=j/7;rod(p,dark,[5.68,.965,.8*k],[6.352-.26*abs(k),.159,1.077*k],.048,8)}
 for(let s of sides){rod(p,bronze,[6.372,.16,0],[6.095,.16,1.107*s],.059);rod(p,gold,[5.72,.965,.837*s],[6.095,.16,1.109*s],.037)}
 // Cab
 box(p,ox,1.21,2.164,0,2.446,.193,2.52,.058)
 box(p,wood,1.213,2.274,0,2.388,.063,2.307)
 for(let s of sides){
 let pc=group(p,'驾驶室侧窗 '+s,1.221,2.209,s*1.166)
 wall(pc,cherry,2.394,2.295,0,[[-.539,.898,.885,1.265,.443],[.539,.898,.885,1.265,.443]])
 for(let k of [0,.808])box(pc,gold,0,k,s*.067,2.404,.05,.064,.016)
 frame(pc,0,.424,.06*s,2.058,.718,ivory,s)
 quad(pc,nameplate,0,.424,.126*s,1.765,.556,s>0?0:PI)
 for(let x of [-1.136,1.136])rod(pc,gold,[x,.027,s*.078],[x,2.3,s*.078],.032)
 batch(pc)}
 for(let front of [true,false]){
 let q=group(p,front?'驾驶前窗':'驾驶室后壁',front?2.355:.069,2.216,0)
 q.rotation.y=F
 wall(q,cherry,2.307,2.31,0,front?[[0,.773,2.105,1.416,.276]]:[[0,.691,1.817,1.39,.46]])
 batch(q)}
 roof(p,1.205,4.488,2.754,1.393,.332,cherry)
 for(let s of sides){box(p,oak,.415,2.778,.72*s,.465,.149,.553,.07);cyl(p,bronze,.415,2.525,.72*s,.056,.501)}
 coupler(p,-.23,1.04)
 batch(p)
}
function gauge(p,x,y,z,r,i){
 let o=group(p,'表盘 '+i,x,y,z)
 cyl(o,bronze,0,0,0,r,.054,'z',48);ring(o,gold,0,0,.035,r*.922,r*.085,'z',56)
 const t=tex(512,512,(c,w,h)=>{
 let f=c.createRadialGradient(256,260,93,256,258,260);f.addColorStop(0,'#ffebc9');f.addColorStop(1,'#d49550');c.fillStyle=f;c.fillRect(0,0,512,512);c.translate(256,256)
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#37251f';c.font='bold 28px Georgia'
 for(let k=0;k<=40;k++){
 let a=.78*PI+k/40*1.44*PI;c.save();c.rotate(a);c.beginPath();c.moveTo(218,0);c.lineTo(k%5?201:187,0);c.strokeStyle=k>33?'#a52310':'#1a1b27';c.lineWidth=k%5?4:7;c.stroke();c.restore()
 if(!(k%5))c.fillText(String(k/5*[2,10,1][i]),163*cos(a),163*sin(a))}
 c.font='24px Georgia';c.fillText(['bar','km/h','bar'][i],0,96);c.fillStyle='#974f17';Star(c,0,-97,14)
 })
 let disk=new T.CircleGeometry(r*.852,48)
 obj(o,disk,mat('Ivory dial '+i,0xeadabf,0,.81,{map:t,emissive:0x533109,emissiveIntensity:.12}),0,0,.034)
 let arm=group(o,'指针 '+i,0,0,.049);needles.push(arm)
 box(arm,red,0,r*.274,0,.013,r*.876,.007,.003);cyl(o,gold,0,0,.061,r*.104,.021,'z',24)
 batch(o)
}
const toolsRig=group(engine,'驾驶台',1.731,3.263,0);toolsRig.rotation.y=-F
let lever=group(toolsRig,'调节手柄',.456,-.129,.093)
function consoleBuild(){
 let p=toolsRig
 box(p,oak,0,-.395,-.104,2.172,1.407,.168,.034);box(p,wood,0,.333,-.027,2.188,.056,.213,.03)
 box(p,blue,0,.036,.026,2.076,.483,.043,.021);for(let y of [-.212,.286])rod(p,honey,[-1.05,y,.053],[1.05,y,.053],.012)
 star(p,0,.331,.079,.027)
 for(let s of sides)box(p,gold,s*1.065,.01,.02,.024,.603,.066,.011)
 for(let [i,t]of [[0,[-.735,.025,.106]],[1,[-.432,.043,.181]],[2,[-.128,.025,.106]]])gauge(p,t[0],t[1],.069,t[2],i)
 for(let s of [-1,1]){
 cyl(p,gold,-.947,.034+.151*s,.111,.062,.048);cyl(p,bronze,-.947,.033+.195*s,.111,.028,.056)
 rod(p,honey,[-.945+.05*s,-.119,.119],[-.945+.05*s,.179,.119],.007)}
 cyl(p,glass,-.947,.034,.111,.047,.276);cyl(p,teal,-.947,-.015,.111,.04,.164)
 const arc=(p,m,r,s,z)=>obj(p,new T.TorusGeometry(r,s,8,48,PI*.72),m,.454,-.138,z).rotation.z=.14*PI
 arc(p,gold,.292,.051,.1);arc(p,dark,.293,.014,.146)
 for(let j=-4;j<=4;j++)box(p,bronze,.454+.326*sin(j*.246),-.138+.326*cos(j*.246),.135,.007,.032,.025).rotation.z=-j*.246
 lever.position.z=.184;cyl(lever,gold,0,.187,0,.023,.383);cyl(lever,gold,0,.341,0,.035,.035)
 ball(lever,red,0,.385,0,.081,.081,.081,30)
 cyl(p,bronze,.456,-.129,.162,.092,.132,'z');cyl(p,gold,.456,-.129,.234,.052,.025,'z')
 box(p,wood,.89,-.149,.161,.29,.062,.21,.018);cyl(p,gold,.89,-.039,.206,.029,.185);cyl(p,honey,.89,-.09,.206,.048,.052)
 box(p,oak,.89,.072,.206,.185,.063,.065,.029,3)
 for(let i=0;i<3;i++){let x=-.825+i*.198;cyl(p,bronze,x,-.646,.144,.049,.314,'z')
 ring(p,red,x,-.646,.26,.09,.011)
 for(let s=0;s<3;s++)rod(p,gold,[x,-.646,.261],[x+cos(U*s/3)*.09,-.646+sin(U*s/3)*.09,.261],.007)}
 box(p,steel,.081,-.697,.056,.769,.624,.092,.026)
 cyl(p,dark,.081,-.693,.135,.286,.106,'z',48);ring(p,bronze,.081,-.693,.18,.276,.029)
 for(let j=-2;j<3;j++)box(p,glow,.081+j*.066,-.69,.19,.023,.249-abs(j)*.046,.019,.008)
 for(let x of [.695,.8,.932])cyl(p,bronze,x,-.663,.097,.031,.784)
 batch(p)
}
function carriage(p,len){
 box(p,dark,0,.925,0,len,.18,2.271,.041);box(p,bronze,0,1.029,0,len+.062,.084,2.4,.033)
 for(let s of sides){
 let x=s*(len/2-.71);axle(p,x,.439)
 box(p,dark,x,.703,0,.785,.344,1.87,.058);box(p,steel,x,.519,0,.21,.27,1.903,.026)
 cyl(p,steel,x,.687,0,.08,2.017,'z');for(let k of sides){
 for(let a=0;a<3;a++)box(p,a==1?gold:steel,x,.65+.061*a,k*.991,1.005-a*.14,.058,.107,.016)
 for(let j of sides)cyl(p,bronze,x+j*.39,.79,k*.987,.046,.287)}}
 box(p,steel,0,.796,0,len-.34,.118,1.73,.029)
 box(p,dark,0,.657,0,len*.354,.383,1.44,.05)
 for(let i of sides){box(p,steel,0,.822,i*1.129,len-.25,.122,.071,.025)
 for(let j=-1;j<=1;j++){box(p,bronze,j*.244,.664,i*.731,.054,.298,.043,.012)}}
 box(p,wood,0,1.086,0,len,.074,2.36,.014)
 for(let k=-6;k<=6;k++)box(p,oak,0,1.125,.17*k,len,.002,.006)
 box(p,rosewood,0,1.129,0,len*.965,.009,1.059,.004)
 let rug=quad(p,carpet,0,1.136,0,.786,len*.947)
 rug.rotation.set(-F,0,F,'XYZ')


}
function fabricForm(p,m,center,dims,sp=.53,bend=.0,k=24){
 let geo=new T.SphereGeometry(1,k,k*.667|0)
 let powers=(x,t)=>Math.sign(x)*pow(abs(x)<.00001?0:abs(x),t)
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
   let a=atan2(pos.getZ(i),pos.getX(i)),b=Math.asin(clamp(pos.getY(i),-1,1))
   let x=powers(cos(a),sp)*powers(cos(b),sp),y=powers(sin(b),sp),z=powers(sin(a),sp)*powers(cos(b),sp)
   let pz=z*(1-.064*x*x-.057*y*y)+bend*x*x
   pos.setXYZ(i,dims[0]*.5*x,dims[1]*.5*y,dims[2]*.5*pz)
 }
 geo.computeVertexNormals()
 return obj(p,geo,m,...center)
}
function pillow(p,center,size,m,thread,lean,turn,flip){
 let g=group(p,'绲边靠枕',...center)
 g.rotation.order='YXZ';g.rotation.y=flip?PI:0;g.rotation.x=lean;g.rotation.z=turn
 let w=size*.5,h=.465*size,d=.191*size
 // stuffed shell sewn shut along the perimeter
 const f=(u,t,s)=>{
  let A=1-u*u,B=1-t*t,ply=pow(max(0,A*B),.59),sw=sin(17*u+7*t)*sin(t*11+4*u)
  let x=u*(w-.017*B),y=t*(h-.022*A)
  let z=s*d*(ply+.124*sw*ply*(1-ply)+.092)
  return [x,y,z]
 }
 for(let s of sides){let a=new T.PlaneGeometry(1,1,20,20),vs=a.attributes.position
  for(let i=0;i<vs.count;i++)vs.setXYZ(i,...f(vs.getX(i)*2,vs.getY(i)*2,s))
  if(s<0){let d=a.index.array;for(let i=0;i<d.length;i+=3){let v=d[i];d[i]=d[i+1];d[i+1]=v}}a.computeVertexNormals();obj(g,a,m)}
 let edge=[]
 for(let i=0;i<4;i++)for(let j=0;j<10;j++){let t=j*.2-1;let [u,y]=[[1,t],[-t,1],[-1,-t],[t,-1]][i];edge.push(f(u,y,0))}
 wire(g,thread,edge,.009,72,true);batch(g)
}
function couch(p,x,z,w,s,m){
 const q=group(p,'绒面座椅',x,1.131,z);if(s<0)q.rotation.y=PI
 let sofa=w>1,fab=sofa?emerald:wine,bead=sofa?jute:edging
 for(let a of sides)for(let b of sides){
  cyl(q,rosewood,(w/2-.09)*a,.083,b*.209,.041,.16,'y',14,.053)
  cyl(q,bronze,(w/2-.09)*a,.022,b*.209,.045,.041,'y',14)}
 box(q,rosewood,0,.173,0,w-.055,.119,.553,.04,2)
 box(q,fascia,0,.141,0,w-.059,.019,.554,.008)
 box(q,fab,0,.341,0,w-.082,.218,.572,.074,2)
 let count=Math.ceil(w/.85)
 for(let i=0;i<count;i++){
  let width=(w-.15)/count,u=(i-(count-1)*.5)*width
  fabricForm(q,fab,[u,.387,-.057],[width,.193,.535],.43,0,24)
  wire(q,bead,[[u-width*.48,.381,-.265],[u-width*.454,.381,-.301],[u,.373,-.324],[u+width*.454,.381,-.301],[u+width*.48,.381,-.265]],.006,24)
 }
 box(q,fab,0,.642,.221,w,.747,.186,.089,2).rotation.x=.102
 let num=Math.max(3,Math.round(w/.157))
 for(let j=0;j<num;j++){let xx=-w/2+w/num*(j+.5)
  let t=fabricForm(q,fab,[xx,.698,.164],[w/num*1.104,.67+.044*cos(PI*xx/w),.19],.478,0,20);t.rotation.x=.116
  if(j%2===0)ball(q,glint,xx,.652,.064,.013,.013,.013,8)}
 for(let a of sides){
  let u=a*(w/2-.046)
  fabricForm(q,fab,[u,.448,-.018],[.16,.443,.571],.51,0,22)
  fabricForm(q,fab,[u,.612,-.02],[.166,.135,.614],.59,0,20)
  wire(q,bead,[[u,.267,-.292],[u,.492,-.311],[u,.622,-.323],[u,.655,-.231],[u,.655,.097]],.007,24)
 }
 batch(q)
}
function lamp(p,x,y,z,s=1){
 let t=group(p,'褶灯',x,y,z);t.scale.setScalar(s)
 spin(t,fascia,0,0,0,[[.086,0],[.096,.011],[.082,.028],[.056,.036],[.036,.053],[.018,.089],[.016,.154],[.031,.174],[.037,.21],[.021,.238],[.016,.31]],'y',28)
 ring(t,honey,0,.015,0,.093,.006,'y');ball(t,teal,0,.12,0,.038,.071,.038,16)
 let g=new T.CylinderGeometry(.081,.158,.192,64,5,true)
 let vs=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<vs.count;i++){let h=uv.getY(i),k=((i%65)%2===0?1:.916)*(1+.196*sin(PI*h))
  vs.setXYZ(i,vs.getX(i)*k,vs.getY(i),vs.getZ(i)*k)}
 g=g.toNonIndexed();g.computeVertexNormals()
 obj(t,g,lampSilk,0,.363,0);ring(t,gold,0,.268,0,.152,.007,'y');ring(t,gold,0,.459,0,.078,.007,'y')
 cyl(t,shine,0,.36,0,.071,.193);ball(t,honey,0,.483,0,.016,.022,.016)
 lightSources.push([t,[0,.376,0],.667*s]);batch(t)
}
function drape(p,x,y,z,s,height,w){
 const q=group(p,'束帘',x,y,z)
 let nx=42,ny=28,ge=new T.PlaneGeometry(w,height,nx,ny),arr=ge.attributes.position
 const curtain=(f,u)=>{
   let width=.212+.81*pow(max(0,(.589-u)/.589),1.21)+.34*pow(max(0,(u-.589)/.411),.784)
   let wav=cos(f*U*5.24+.7*sin(u*5+f)),fold=(.016+.039*width)
   return [(w*width*f+.013+.017*sin(u*5.4))*s,-u*height+.026*u*wav+.02*sin(5*f)*sin(PI*u),fold*wav+.017*sin(u*PI*3)]
 }
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)arr.setXYZ(j*(nx+1)+i,...curtain(i/nx,j/ny))
 ge.computeVertexNormals();const fabric=obj(q,ge,drapeMat)
 const selvage=wire(q,jute,Array.from({length:33},(_,i)=>curtain(.99,i/32)),.006,40)
 const bottom=wire(q,jute,Array.from({length:75},(_,i)=>curtain(i/74,.978)),.006,80)
 curtains.push({...panel(curtains.length,height),height,surfaces:[fabric,selvage,bottom],applied:0})
 for(let k of [0,.022]){let b=ring(q,gold,.079*s,-.59*height+k,0,.09,.011,'y',20);b.scale.z=.715}
 wire(q,jute,[[.155*s,-.59*height,.026],[.187*s,-.629*height,.063],[.173*s,-.716*height,.054]],.008,14)
 ball(q,gold,.173*s,-.714*height,.054,.023,.038,.025,14)
 cyl(q,jute,.173*s,-.774*height,.054,.034,.066*height,'y',14,.012)
}
function plant(p,x,y,z,k=1){
 const pl=group(p,'植栽',x,y,z);pl.scale.setScalar(k)
 spin(pl,teal,0,0,0,[[0,0],[.123,0],[.147,.076],[.161,.194],[.155,.28],[.167,.302],[.136,.302],[.13,.274]])
 for(let [w,h] of [[.139,.045],[.157,.253],[.167,.307]])ring(pl,gold,0,h,0,w,.009,'y')
 cyl(pl,stem,0,.296,0,.142,.012)
 let colors=[0x0d513e,0x28633d,0x4c823a,0x84a446,0x577829].map(c=>mat('Boxwood',c,0,.52,{side:T.DoubleSide}))
 let n=31
 for(let j=0;j<n;j++){
  let a=j*2.399,t=.27+rnd()*.91,r=.058+.176*sin(t),off=.415+.451*cos(t)+.117*rnd()
  let p0=v(.05*cos(a),.284,.05*sin(a)),p1=v(cos(a)*r,off,sin(a)*r)
  rod(pl,stem,[...p0],[...p1],.008,6)
  for(let k=0;k<8;k++){
   let pos=p0.clone().lerp(p1,.39+.083*k),az=a+(k%2?1.04:-1.04)+rnd()*.83
   let b=group(pl,'叶',...pos);b.rotation.y=az;b.rotation.z=.32+.73*rnd()
   let g=new T.PlaneGeometry(1,1,2,6),q=g.attributes.position
   let length=.086+rnd()*.105
   for(let i=0;i<q.count;i++){let u=q.getX(i)*2,t=q.getY(i)+.5
   q.setXYZ(i,t*length,length*(.23*sin(t*PI)-.052*abs(u)),sin(t*PI)*.039*u)}
   g.computeVertexNormals()
   let o=obj(pl,g,colors[(j+k)%5],0,0,0)
   o.geometry=g;o.position.copy(pos);o.quaternion.copy(b.quaternion);pl.remove(b)
  }
 }
 batch(pl)
}

function table(p,x,z,r=.324){
 cyl(p,bronze,x,1.165,z,.139,.068);cyl(p,honey,x,1.221,z,.101,.061,'y',24,.041)
 cyl(p,gold,x,1.459,z,.029,.505,'y',16)
 cyl(p,bronze,x,1.679,z,.055,.112,'y',24,.126)
 cyl(p,rosewood,x,1.745,z,r,.066,'y',58)
 cyl(p,walnut,x,1.777,z,r-.012,.008,'y',60)
 ring(p,fascia,x,1.747,z,r,.011,'y')
 ring(p,gold,x,1.781,z,r-.017,.004,'y',64)
 ring(p,bronze,x,1.781,z,r-.025,.002,'y',64)
 ring(p,bronze,x,1.718,z,r-.017,.012,'y',64)
}

function theatre(){
 let p=cinema,L=4.632
 carriage(p,L);coupler(p,-2.527,.981)
 for(let s of sides){
 let ps=group(p,'拱窗 '+s,0,1.076,s*1.151);wall(ps,cherry,L,2.548,0,[-1,0,1].map(j=>[j*1.454,.742,1.226,1.68,.516]))
 for(let j=-1;j<=1;j++){
 let x=j*1.454;frame(ps,x,.382,s*.054,1.244,.529,ivory,s)
 star(ps,x,.381,s*.131,.071,s>0?0:PI)
 for(let b of sides)rod(ps,bronze,[x+.108*b,.381,s*.128],[x+.435*b,.381,s*.128],.005,6)
 
 for(let a of sides){drape(p,x-.571*a,3.563,s*1.066,a,1.718,.628)}
 table(p,x,.734*s,.199);lamp(p,x,1.78,s*.734,.881)
 rod(p,gold,[x-.617,3.559,s*1.07],[x+.617,3.559,s*1.07],.023)
 for(let j of sides){
 let tt=group(p,'影院卡座',x+.503*j,0,.728*s);tt.rotation.y=j*F;tt.scale.set(1,.874,.657);couch(tt,0,0,.662,1,leather);tt.position.y=.146
 }
 
 }
 for(let j=0;j<4;j++){let x=(j-1.5)*1.457;box(ps,gold,x,1.281,s*.061,.066,2.5,.056,.019);for(let h of [.161,.633,2.371])box(ps,honey,x,h,s*.074,.1,.063,.067,.015)}
 for(let y of [.055,.69,2.508])rod(ps,gold,[-L/2,y,s*.064],[L/2,y,s*.064],.034)
 batch(ps)
 let end=group(p,'车门',s*(L/2-.042),1.091,0);end.rotation.y=F
 wall(end,ox,2.281,2.513,0,[[0,.754,.772,1.327,.32]])
 for(let j of [-1,1]){box(end,gold,.468*j,1.251,-s*.062,.06,2.496,.06,.018);frame(end,.792*j,1.369,-s*.055,.491,1.924,wood,-s)}
 box(end,gold,0,.649,-s*.062,.874,.023,.035);ball(end,gold,-.344,.59,-s*.098,.036)
 batch(end)
 }
 // Red velvet booths and a pair of inlay strips in the aisle.
 // pull-down projection screen
 let screen=group(p,'银幕',-2.176,2.479,0);screen.rotation.y=F
 box(screen,wood,0,0,0,2.109,1.203,.072,.036)
 box(screen,gold,0,0,.05,1.993,1.071,.043,.021)
 box(screen,black,0,0,.074,1.944,1.011,.032,.014)
 const projector=mat('逐帧 · 开映前',0xffedc2,0,.74,{map:tex(768,384,(c,w,h)=>{
 c.fillStyle='#ffedcc';c.fillRect(0,0,w,h);letters(c,153,264,241,2,'#1a3038')
 c.strokeStyle='#ac7734';c.lineWidth=2;c.strokeRect(12,12,w-24,h-24)
 for(let s of [50,718]) {c.fillStyle='#b88747';Star(c,s,192,11)}
 })})
 quad(screen,projector,0,0,.092,1.86,.933)
 for(let y of [-.607,.607])rod(screen,gold,[-1.057,y,0],[1.057,y,0],.034)
 batch(screen)
 for(let s of sides){
  box(p,gold,0,3.551,s*1.117,L-.107,.058,.096,.018)
  rod(p,bronze,[-2.239,3.677,s*.795],[2.237,3.677,s*.795],.032)
 }
  roof(p,0,3.634,L+.126,1.29,.218,blue)
 box(p,blue,0,3.972,0,L-.513,.342,1.53,.048)
 for(let s of sides){for(let j=-5;j<=5;j++){
 let x=j*.347;box(p,bronze,x,3.982,s*.768,.262,.214,.027,.013);box(p,glow,x,3.982,s*.787,.217,.177,.027,.013)}
 box(p,gold,0,3.838,s*.764,L-.51,.027,.027)}
 roof(p,0,4.176,L-.324,.854,.06,blue)
 for(let j of [-1,0,1]){
 let x=j*1.42;cyl(p,gold,x,3.686,0,.225,.101,'y');ball(p,glow,x,3.613,0,.172,.099,.172)
 for(let a of sides){box(p,gold,x+.692*a,3.647,0,.032,.037,2.225)}}
 batch(p)
}

function tabletop(p){
 // Tea service, notebook and a strip of 35mm frames.
 let x=-.157,z=.078
 cyl(p,ivory,x,.014,z,.108,.021,'y',40,.124);ring(p,gold,x,.026,z,.117,.004,'y')
 spin(p,teal,x,.024,z,[[.041,0],[.048,.01],[.057,.016],[.073,.046],[.079,.101],[.078,.121],[.073,.121],[.071,.088]],'y',40)
 ring(p,honey,x,.145,z,.076,.004,'y');cyl(p,mat("Tea",0x6a260a,.5,.476),x,.133,z,.074,.003)
 ring(p,gold,x-.082,.096,z,.037,.008)
 let journal=group(p,'场记本',.016,.017,-.171);journal.rotation.y=-.132
 box(journal,ox,0,0,0,.249,.024,.31,.009)
 for(let i of sides){let ob=box(journal,silk,0,.016,i*.076,.24,.017,.149,.008);ob.rotation.x=i*.05}
 let film=group(journal,'胶片',-.005,.034,-.002);film.rotation.y=-.289
 box(film,black,0,0,0,.098,.006,.298)
 for(let s of sides)for(let i=-9;i<=9;i++)box(film,ivory,.041*s,.0038,i*.015,.006,.001,.008)
 for(let k=-1;k<=1;k++){
 box(film,teal,0,.0041,.096*k,.066,.002,.085);box(film,ivory,-.013,.0054,.096*k,.036,.001,.081)
 cyl(film,red,-.014,.0062,.096*k-.016*k,.009,.001,'y',14)}
 batch(film);batch(journal);batch(p)
}
function crest(p,x,y,z,sign=1){
 star(p,x,y,z,.077,sign*F)
 for(let b of sides){
  rod(p,bronze,[x,y,z+.1*b],[x,y,z+.322*b],.009)
  ball(p,gold,x,y,z+.346*b,.016)
 }
}
function observation(){
 const p=lounge,L=4.129
 carriage(p,L)
 let q=group(p,'连接门',L/2-.062,1.124,0);q.rotation.y=F
 wall(q,forest,2.29,2.392,0,[[0,.72,.791,1.354,.388]])
 for(let s of sides){
  frame(q,.815*s,1.205,-.055,.522,2.128,rosewood,-1)
  for(let y of [.325,1.128,1.949]){
   star(q,s*.809,y,-.124,y>1&&y<1.9?.086:.037,PI)
  }
  cyl(q,bronze,.505*s,1.171,-.08,.028,2.302)
  for(let h of [.123,2.277])cyl(q,gold,.505*s,h,-.08,.051,.136)
  box(q,gold,s*.368,.409,-.05,.019,.46,.037)
 }
 frame(q,0,.425,-.057,.804,.48,blue,-1)
 box(q,gold,0,.713,-.083,.894,.053,.051,.017)
 ball(q,gold,.328,.789,-.104,.051)
 batch(q)
 const y=3.046,r=.634,h=1.165
 for(let s of sides){
  box(p,teal,0,1.427,h*s,L,.713,.106,.025)
  for(let j=-1;j<=1;j++){
   frame(p,1.303*j,1.435,1.217*s,1.166,.491,blue,s)
   for(let a of sides){
    let u=1.303*j;wire(p,fascia,[[u-.486,1.427,1.286*s],[u-.407,1.427+.13*a,1.286*s],[u,1.427+.14*a,1.286*s],[u+.407,1.427+.13*a,1.286*s],[u+.486,1.427,1.286*s]],.006,24)
   }
   star(p,1.303*j,1.427,1.29*s,.056,s>0?0:PI)
  }
  for(let j of [1.089,1.749,3.027])rod(p,bronze,[-2.053,j,s*1.213],[2.053,j,s*1.213],.034)
  box(p,rosewood,0,1.774,1.156*s,L+.031,.068,.197,.019)
  rod(p,honey,[-2.085,1.8,1.247*s],[2.085,1.8,1.247*s],.014)
  rod(p,gold,[-2.061,1.747,1.068*s],[2.061,1.747,1.068*s],.019)
  for(let i of [-1,1]){
   frame(p,i*.994,1.414,1.104*s,1.84,.478,rosewood,-s)
  }
  // A single outward-oriented pane, no coincident back shell.
  quad(p,glass,0,2.41,h*s,L-.03,1.284,s>0?0:PI)
  couch(p,.781,.748*s,1.807,s,emerald)
  pillow(p,[1.261,1.753,.652*s],.37,flax,jute,.41,.166*s,s<0)
  pillow(p,[.493,1.782,.656*s],.398,russet,jute,.36,-.129*s,s<0)
  drape(p,-2,3.032,s*1.092,1,1.216,.412)
  drape(p,1.931,3.023,s*1.092,-1,1.217,.426)
  rod(p,fascia,[-2.012,3.033,s*1.093],[1.958,3.033,s*1.093],.018)
 }
 // Crown and longitudinal muntins
 const can=new T.CylinderGeometry(1,1,L-.049,64,1,true,-F,PI)
 let o=obj(p,can,glass,0,y,0);o.scale.set(h,1,r);o.rotation.set(-F,-F,0,'YXZ')
 for(let i=-2;i<=2;i++){
  let x=i*(L/4-.022),coords=[]
  for(let s of sides){
   let z=h*s
   cyl(p,forest,x,2.421,z,.047,1.327)
   for(let a of [-1,1])rod(p,gold,[x,1.789,z+a*.044],[x,y,z+a*.044],.014)
   for(let [ht,rad,thick]of [[1.843,.078,.069],[1.903,.062,.038],[2.981,.065,.028],[3.03,.073,.064]])cyl(p,gold,x,ht,z,rad,thick,'y',20)
  }
  for(let j=0;j<33;j++)coords.push([x,y+r*sin(PI*j/32),h*cos(PI*j/32)])
  wire(p,forest,coords,.046,40)
  for(let a of [-1,1])wire(p,gold,coords.map(([xx,yy,zz])=>[xx+.018*a,yy+.031*(yy-y)/r,zz+.04*zz/h]),.017,42)
  wire(p,honey,coords.map(([xx,yy,zz])=>[xx,yy-.041*(yy-y)/r,zz-.038*zz/h]),.013,40)
 }
 for(let j of [-1,0,1])rod(p,fascia,[-2.047,y+r*cos(j*.721),h*sin(j*.721)],[2.047,y+r*cos(j*.721),h*sin(j*.721)],.016)
 for(let s of sides){
  if(s<0){
   let a=archPath(2*h,2.092,r);let g=obj(p,new T.ShapeGeometry(a),glass,-2.038,1.586,0);g.rotation.y=-F
   // Fine gilding laid onto the rear pane.
   for(let j=0;j<2;j++){
     let path=[],z=h-.091-j*.029
     for(let i=0;i<=48;i++){let t=i*PI/48;path.push([-2.04,y+(r-.086-.029*j)*sin(t),z*cos(t)])}
     wire(p,fascia,path,j?.003:.005,56)
     for(let a of sides)rod(p,fascia,[-2.04,1.624,z*a],[-2.04,y,z*a],j?.003:.005,8)
   }
   let x=-2.035
   box(p,teal,x,1.355,0,.084,.5,2.353,.019);box(p,walnut,x,1.599,0,.158,.051,2.359,.018)
   for(let k of [1.14,1.553])for(let a of sides)rod(p,gold,[x+a*.051,k,-h],[x+a*.051,k,h],.019)
   crest(p,-2.096,1.351,0,-1)
  }else{
   let sh=archPath(1.646,.239,.234)
   let g=obj(p,new T.ShapeGeometry(sh),glass,2.009,3.417,0);g.rotation.y=F
  }
 }
 table(p,-1.219,.701,.373)
 let desk=group(p,'茶与电影',-1.214,1.782,.721);desk.rotation.y=-F;desk.scale.setScalar(.921);tabletop(desk)
 lamp(p,-1.366,1.782,.886,1.16)
 couch(p,-1.218,-.721,1.274,-1,emerald)
 pillow(p,[-1.182,1.804,-.665],.459,flax,jute,.387,-.222,true)
 // A narrow walnut cabinet with a second reading lamp, facing the bay.
 box(p,rosewood,-.36,1.433,-.799,.353,.593,.487,.036)
 for(let k of [1.273,1.455,1.637]){
  box(p,oak,-.36,k,-.547,.301,.136,.029,.013)
  ball(p,honey,-.36,k,-.51,.028)
 }
 box(p,walnut,-.36,1.746,-.799,.403,.06,.546,.017)
 lamp(p,-.36,1.783,-.832,1.029)
 box(p,blue,0,3.686,0,2.447,.179,.714,.059)
 box(p,gold,0,3.778,0,2.52,.054,.762,.021);box(p,teal,0,3.825,0,2.578,.083,.798,.038)
 for(let j=-3;j<=3;j++)for(let s of sides)box(p,glow,j*.311,3.693,s*.36,.208,.092,.029,.013)
 // rounded observation balcony
 box(p,blue,-2.419,.963,0,.89,.184,2.366,.084,3)
 box(p,gold,-2.41,1.051,0,.899,.039,2.352,.019)
 for(let i=-5;i<=5;i++)box(p,walnut,-2.411,1.083,i*.207,.844,.043,.203,.009)
 for(let j=-5;j<=5;j++){
  let z=j*.199
  let end=abs(j)==5
  spin(p,end?gold:fascia,-2.765,1.091,z,[[.046,0],[.046,.048],[.039,.063],[.025,.079],[.024,.147],[.037,.166],[.027,.19],[.016,.24],[.023,.439],[.034,.51],[.023,.562],[.022,.65],[.042,.658]],'y',12)
  ring(p,honey,-2.765,1.273,z,.033,.008,'y',14)
  if(end)ball(p,honey,-2.765,1.81,z,.046)
 }
 for(let y of [1.236,1.675,1.761]){
  let t=y>1.75?.041:.014
  let m=y>1.75?walnut:gold
  rod(p,m,[-2.767,y,-1],[-2.767,y,1],t,20)
  for(let s of sides){
   wire(p,m,[[-2.767,y,1*s],[-2.737,y,1.077*s],[-2.651,y,1.105*s],[-2.504,y,1.105*s],[-2.058,y,1.105*s]],t,21)
   if(y>1.7){cyl(p,bronze,-2.362,1.433,s*1.105,.023,.667);cyl(p,honey,-2.069,1.433,s*1.105,.034,.667)}
  }
 }
 for(let s of sides){
  cyl(p,gold,-2.897,.959,.864*s,.107,.097,'x');cyl(p,bronze,-2.933,.959,.864*s,.119,.044,'x')
  ring(p,honey,-2.96,.959,.864*s,.093,.014,'x')
  ball(p,ruby,-2.962,.959,.864*s,.056,.083,.083,24)
  box(p,dark,-2.69,.762,.977*s,.134,.308,.094,.021)
 }
 star(p,-2.876,.966,0,.063,-F)
 plant(p,-2.414,1.111,-.811,1.097)
 batch(p)
}

locomotive();consoleBuild();theatre();observation();move(0);swapFinishes(train);
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
// Split large faces for soft contact shading. Leave the original editable meshes intact.
function refinePanels(g,limit){
 let p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?.array,existing=g.index?.array
 let s=p.length/3, more=[], tris=[], res=limit*limit
 const get=(i,c)=>i<s?p[3*i+c]:more[8*(i-s)+c]
 const val=(i,c)=>i<s?(c<3?p[3*i+c]:c<6?n[3*i+c-3]:uv?uv[2*i+c-6]:0):more[8*(i-s)+c]
 function sq(a,b){let x=get(a,0)-get(b,0),y=get(a,1)-get(b,1),z=get(a,2)-get(b,2);return x*x+y*y+z*z}
 function divide(i,j,k,t){
   let a=sq(i,j),b=sq(j,k),c=sq(k,i)
   let l=max(a,b,c)
   if(t===0||l<res||(l<res*16 && 2*(a*b+a*c+b*c)-a*a-b*b-c*c<.019*l*l)){tris.push(i,j,k);return}
   if(b>a&&b>=c){let h=i;i=j;j=k;k=h}else if(c>a&&c>b){let h=k;k=j;j=i;i=h}
   let m=s+more.length/8
   for(let h=0;h<8;h++)more.push((val(i,h)+val(j,h))/2)
   divide(i,m,k,t-1);divide(m,j,k,t-1)
 }
 if(existing){for(let i=0;i<existing.length;i+=3)divide(existing[i],existing[i+1],existing[i+2],10)}
 else for(let i=0;i<s;i+=3)divide(i,i+1,i+2,10)
 if(!more.length)return g.clone()
 let N=s+more.length/8
 let a=new Float32Array(3*N),b=new Float32Array(3*N),c=new Float32Array(2*N)
 a.set(p);b.set(n);if(uv)c.set(uv)
 for(let i=s,j=0;i<N;i++){
  for(let h=0;h<3;h++)a[i*3+h]=more[j++]
  for(let h=0;h<3;h++)b[i*3+h]=more[j++]
  c[2*i]=more[j++];c[2*i+1]=more[j++]
 }
 let out=new T.BufferGeometry()
 out.setIndex(tris)
 out.setAttribute('position',new T.BufferAttribute(a,3))
 out.setAttribute('normal',new T.BufferAttribute(b,3))
 if(uv)out.setAttribute('uv',new T.BufferAttribute(c,2))
 return out
}
const anchors=[engine,cinema,lounge].map(()=>({value:new T.Matrix4()}))
function softShadows(){
 function decodeBytes(str){
   let b=atob(str),v=new Uint8Array(b.length)
   for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i)
   return unzlibSync(v)
 }
 const payload='__AO__' 
 let volume='__FIELD__',field
 if(volume&&!window.bakeIt){
   field=new T.Data3DTexture(decodeBytes(volume),560,176,112)
   field.type=T.UnsignedByteType;field.format=T.RedFormat;field.unpackAlignment=1
   field.minFilter=T.LinearMipMapLinearFilter;field.magFilter=T.LinearFilter
   field.generateMipmaps=true;field.needsUpdate=true
 }
 const baker=!!window.bakeIt
 if(!baker&&!payload)return
 const data=baker?null:decodeBytes(payload)
 const all=[],cacheByCar=anchors.map(()=>new Map())
 let offset=0,totalT=0
 train.updateMatrixWorld(true)
 train.traverse(o=>{
  let m=o.material
  if(!o.isMesh||m.transparent||m===shine||m===glow||m===lampSilk||m===ruby)return
  let parent=o
  while(parent.parent&&parent.parent!==train)parent=parent.parent
  const car=max(0,[engine,cinema,lounge].indexOf(parent)),bases=cacheByCar[car]
  let old=o.geometry
  let pitch=[carpet,walnut,rosewood,flax].includes(m)?.092:[emerald,wine].includes(m)?.095:[gold,honey,bronze,fascia,steel,nickel,black,dark].includes(m)?.372:.18
  const g=[emerald,wine].includes(m)?refinePanels(old,pitch):old.clone()
  const v=g.attributes.position.count
  if(baker){
    const w=g.clone().applyMatrix4(o.matrixWorld)
    let indices=g.index?new Uint32Array(g.index.array):Uint32Array.from({length:v},(_,i)=>i)
    all.push(new Uint32Array([v,indices.length]),w.attributes.position.array,w.attributes.normal.array,indices)
    totalT+=indices.length/3
  }else{
    if(typeof window.keepEditable!=='undefined')g.baseShape=old
    g.setAttribute('ambient',new T.BufferAttribute(data.subarray(offset,offset+v),1,true))
    if(!bases.has(m)){
     let a=m.clone()
     a.baseFinish=m
     let bs=[wine,emerald,flax,russet,drapeMat].includes(m)?.91:
            [gold,bronze,honey,nickel,steel,dark,fascia].includes(m)?.38:
            [walnut,rosewood].includes(m)?.038:m===reelGold?0.:.033
     let strength=m===reelGold?0.0:[gold,honey,bronze,fascia].includes(m)?.56:1
     a.onBeforeCompile=q=>{
      q.uniforms.shelter={value:field};q.uniforms.bakeTransform=anchors[car]
      q.vertexShader='uniform mat4 bakeTransform;attribute float ambient; varying float skyAmbient;varying vec3 fpos;varying vec3 fdir;varying vec3 reel;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      skyAmbient=ambient;
      reel=position;
      fpos=(bakeTransform*modelMatrix*vec4(position,1.)).xyz;
      fdir=mat3(bakeTransform)*(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;`)
      q.fragmentShader=`varying float skyAmbient; varying vec3 fpos; varying vec3 fdir; varying vec3 reel;
      uniform highp sampler3D shelter;
      `+q.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 un=normalize(fdir);
      vec3 mapDim=vec3(17.5,5.5,3.5);
      vec3 center=fpos+vec3(8.75,.25,1.75);
      float sm=textureLod(shelter,(center+un*.052)/mapDim,0.).r;
      float mid=textureLod(shelter,(center+un*.099)/mapDim,1.).r;
      float farO=textureLod(shelter,(center+un*.185)/mapDim,2.).r;
      float wide=textureLod(shelter,(center+un*.38)/mapDim,3.).r;
      float acc=max(0.,sm-.185)*.86+max(0.,mid-.05)*.79+farO*.676+wide*.57;
      float aFog=mix(1.,exp(-1.26*acc),${strength.toFixed(2)});
      float vis=mix(aFog,skyAmbient,${bs.toFixed(3)});
      vec3 warmth=mix(vec3(.15,.096,.071),vec3(1.),pow(vis,1.61));
      ${m===reelGold?`
      vec2 qp=reel.xy;float r=length(qp);float angle=atan(qp.y,qp.x);
      float l=1.;
      for(int i=0;i<5;i++){
        float a=float(i)*1.25663706+1.5707963;
        l=min(l,length(qp-vec2(cos(a),sin(a))*.57));
      }
      float rings=(1.-.32*exp(-max(0.,l-.232)*38.))*(1.-.39*exp(-max(0.,abs(.90-r)) *39.))*(1.-.36*exp(-max(0.,r-.224)*20.));
      float brushed=1.+.022*sin(418.*r)+.01*sin(685.*r);
      float gleam=.84+.27*cos(2.*angle+.53)+.084*sin(6.*angle-.22);
      warmth*=rings*brushed*gleam;`:''}
      outgoingLight*=warmth;
      #include <opaque_fragment>`)
     }
     a.customProgramCacheKey=()=> 'ambient-r2'+bs+strength
     bases.set(m,a)
    }
    o.geometry=g;o.material=bases.get(m)
  }
  offset+=v
 })
 if(baker){
  window.dumpMesh=()=>{
    let a=document.createElement("a")
    a.href=URL.createObjectURL(new Blob(all));a.download='surface.bin';a.click()
    return {vertices:offset,triangles:totalT}
  }
 }else if(offset!==data.length)throw Error('Contact shading data mismatch')
}
softShadows()
// Bind after the baked geometry is installed. Only the velvet and its two sewn
// edges deform. Every displacement is evaluated from rest, never accumulated.
function bindHem(o,height){
 const g=o.geometry,pos=g.attributes.position,normal=g.attributes.normal
 const rest=pos.array.slice(),n0=normal.array.slice(),free=[]
 const pinned=buckle*height,span=height-pinned
 for(let i=0;i<pos.count;i++){
    const t=(-pos.getY(i)-pinned)/span
    if(t>0)free.push([i*3,Math.min(1,t*t),t<1?-2*t/span:0])
 }
 pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
 return shift=>{
    const a=pos.array,n=normal.array
    for(const [i,weight,gradient] of free){
       a[i]=rest[i]+shift*weight
       // Inverse-transpose normal for the X shear, so velvet shading follows it.
       if(shift===0){n[i]=n0[i];n[i+1]=n0[i+1];n[i+2]=n0[i+2];continue}
       const x=n0[i],y=n0[i+1]-shift*gradient*x,z=n0[i+2]
       const scale=1/Math.max(.000001,Math.sqrt(x*x+y*y+z*z))
       n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale
    }
    pos.needsUpdate=true;normal.needsUpdate=true
 }
}
for(const p of curtains)p.warp=p.surfaces.map(o=>bindHem(o,p.height))
function updateHems(){
 for(const p of curtains){
    if(p.x===p.applied)continue
    p.applied=p.x
    for(const warp of p.warp)warp(p.x)
 }
}

const haloTexture=tex(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);for(let [a,b]of [[0,.95],[.17,.55],[.38,.2],[.72,.055],[1,0]])g.addColorStop(a,'rgba(255,200,94,'+b+')');c.fillStyle=g;c.fillRect(0,0,128,128)})
const halos=[]
for(let [p,pt,r] of lightSources){
 let haze=new T.Sprite(new T.SpriteMaterial({map:haloTexture,opacity:.64,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));haze.position.set(...pt);haze.scale.setScalar(r);p.add(haze);halos.push(haze)
}
function environment(){
 let w=768,h=384,d=new Uint16Array(w*h*4),k=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let a=U*(i/w-.5), y=(j/h-.5)*PI,Y=sin(y),x=cos(a)*cos(y),z=sin(a)*cos(y)
 let b=.144+max(0,Y)*.55+pow(abs(Y),5)*.32
 let hot=(abs(x-.4)<.23&&z>0&&Y>.36&&Y<.76?3:0)+(abs(x+.35)<.1&&z<0&&Y>-.08&&Y<.8?5:0)+(x>.5&&abs(z)<.29&&Y>.18&&Y<.45?3:0)
 hot+=pow(max(0,x*.35+Y*.82-z*.45),20)*5+26*pow(max(0,-x*.69+Y*.427+z*.584),99)
 if(Y<.209&&Y>-.352)b*=.14; if(Y>.08&&Y<.21&&abs(z)>.54)hot+=1.34;if(x<-.81&&Y<.5&&Y>-.3)hot+=2.09;if(abs(x-.41)<.088&&z>.1&&Y>-.13&&Y<.665)hot+=3.85
 if(Y<-.5)b*=.8; hot+=5.7*pow(max(0,sin(PI*clamp((Y+.548)/.125,0,1))),2)*pow(abs(z),3); if(abs(Y+.2)<.092)hot+=.44; if(abs(Y-.335)<.05)hot+=.887; if(abs(x+.811)<.07&&Y>.04) hot+=2.65
 let warm=1-max(0,Y)
 d[k++]=T.DataUtils.toHalfFloat(b*(.85+.34*warm)+hot);d[k++]=T.DataUtils.toHalfFloat(b*.98+hot*.87);d[k++]=T.DataUtils.toHalfFloat(b*(1.4-warm*.44)+hot*.72);d[k++]=T.DataUtils.toHalfFloat(1)
 }
 const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.HalfFloatType)
 t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true
 scene.environment=t
}
environment()
const skyTex=new T.TextureLoader().load('data:image/jpeg;base64,__AIR__',()=>{skyReady=true;invalidate()})
let skyReady=false
skyTex.wrapS=T.RepeatWrapping;glassMap.value=skyTex
const sky=new T.Mesh(new T.SphereGeometry(1360,56,36),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{tex:{value:skyTex},night:{value:0}},vertexShader:`varying vec3 direction;
 void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tex;uniform float night; varying vec3 direction;
 float hash(vec2 p){p=fract(p*vec2(343.3,396.7));p+=dot(p,p+21.87);return fract(p.x*p.y);}
 void main(){
 vec3 d=normalize(direction);
 vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,asin(d.y)*.318309886+.5);
 vec3 c=texture2D(tex,uv).rgb;
 c=mix(vec3(.585,.838,.931),c,smoothstep(-.01,.27,d.y));
 c=mix(c,vec3(.361,.716,.871),smoothstep(.15,.8,d.y)*.296);
 float f=smoothstep(-.12,.5,d.y);
 vec3 dusk=mix(vec3(.86,.49,.42),vec3(.18,.3,.55),smoothstep(-.03,.15,d.y));
 vec3 t=mix(dusk,vec3(.026,.073,.16),f);
 float e=smoothstep(.56,1.05,c.r);
 t=mix(t,mix(vec3(.085,.122,.248),vec3(.44,.484,.597),e),smoothstep(-.02,.19,-d.y));
 vec2 p=uv*vec2(950.,475.);
 vec2 grid=floor(p);
 vec2 drift=vec2(hash(grid*1.732+5.),hash(grid*.797+17.));
 float sp=.22+.095*hash(grid*1.227+51.);
 float sd=length(fract(p)-.5-.53*(drift-.5));
 float star=smoothstep(.991,1.,hash(grid))*(1.-smoothstep(.015,sp,sd))*smoothstep(.03,.18,d.y);
 vec3 mdir=normalize(vec3(-1.,.28,.38));
 float moonD=length(d-mdir); float moon=1.-smoothstep(.024,.026,moonD);
 float bite=1.-smoothstep(.022,.024,length(d-normalize(mdir+vec3(0.,.009,.012))));
 t+=star*.91+(moon*(1.-bite)+.29*exp(-moonD*21.))*vec3(.99,.93,.77);
 gl_FragColor=vec4(mix(c,t,night),1.);}`}))
sky.renderOrder=-20;scene.add(sky)
scene.fog=new T.Fog(0xffe9d2,37,75)
let hemi=new T.HemisphereLight(0xeefaff,0xced9ff,.51), key=new T.DirectionalLight(0xffe4c5,2.05),back=new T.DirectionalLight(0xffc890,2.52)
key.position.set(-66,116,57);back.position.set(24,8,-35);scene.add(hemi,key,back)
key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-99,right:99,bottom:-97,top:97,near:10,far:296});key.shadow.bias=-.00025;key.shadow.normalBias=.071;key.shadow.radius=3
let indoor=[]
for(let [p,x,y,z,k] of [[cinema,0,2.88,0,2.15],[lounge,-1.373,2.269,.92,1.11],[engine,1.195,4.119,-.231,.78],[lounge,-.36,2.129,-.711,.68]]){
 let l=new T.PointLight(0xffb35c,k,3.36,1.63);p.add(l);l.position.set(x,y,z);indoor.push(l)
}
function colorScheme(n){
 sky.material.uniforms.night.value=n;lightMode.value=n;lampSilk.emissiveIntensity=n?1.52:.63
 scene.environmentIntensity=n?.31:.558
 key.intensity=n?.619:2.018;key.color.set(n?0xa9c8ff:0xfff0d4)
 hemi.intensity=n?.342:1.181
 back.intensity=n?.843:1.138
 back.color.set(n?0xff9960:0xffcc8d)
 glow.emissiveIntensity=n?2.71:1.37
 scene.fog.color.set(n?0x314b66:0xc4e4ed)
 halos.forEach(o=>o.material.opacity=n?.767:.326)
 indoor.forEach((l,i)=>l.intensity=(n?[2.94,1.74,1.03,.874]:[1.221,.536,.409,.372])[i])
 document.body.classList.toggle('dusk',!!n)
 logoPaint(n?'#fff3d7':'#182c3a')
}
colorScheme(0)
const steamMap=tex(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffffffef');g.addColorStop(.49,'#ffffff83');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,w,h)})
const exhaust=group(scene,'steam')
let vapour=[]
for(let k=0;k<26;k++){let a=new T.Sprite(new T.SpriteMaterial({map:steamMap,transparent:true,depthWrite:false,toneMapped:false}));exhaust.add(a);vapour.push(a)}
import {point as routePoint,frame as basis,trainFrame,offset as localOffset,markers,length as circumference,stopsAt,wrap,speedAt,ease} from './route.mjs'
import {buildWorld,clouds,banks} from './coast.mjs'
const arch=buildWorld(),mist=clouds()
scene.add(arch.root,mist)
const shore=new Uint8Array(768*768)
for(let [x,z,rx,rz] of arch.islands){
 for(let i=max(0,Math.floor((x-rx-9)*3+384));i<=min(767,(x+rx+9)*3+384);i++)
 for(let j=max(0,Math.floor((z-rz-9)*3+384));j<=min(767,(z+rz+9)*3+384);j++){
  let dk=Math.hypot(((i-384)/3-x)/rx,((j-384)/3-z)/rz)
  let k=clamp(1-(dk-1)*min(rx,rz)/8,0,1)
  shore[j*768+i]=max(shore[j*768+i],Math.round(255*k*k))
 }
}
const shoretex=new T.DataTexture(shore,768,768,T.RedFormat)
shoretex.minFilter=shoretex.magFilter=T.LinearFilter;shoretex.needsUpdate=true
const clock={value:0},dusk={value:0}
const oceanMat=new T.MeshPhongMaterial({color:0xffffff,specular:0x4c7a85,shininess:39})
oceanMat.onBeforeCompile=s=>{
 s.uniforms.time=clock;s.uniforms.nightfall=dusk;s.uniforms.reef={value:shoretex}
 s.vertexShader='varying vec3 seapos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseapos=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader=`uniform sampler2D reef;
 uniform float time,nightfall;
 varying vec3 seapos;
 float rndSea(vec2 z){vec3 p=fract(vec3(z.xyx)*vec3(.211,.157,.119));p+=dot(p,p.yzx+17.37);return fract((p.x+p.y)*p.z);}
 float surf(vec2 a){
 vec2 p=floor(a),b=fract(a);
 b=b*b*(3.-2.*b);
 return mix(mix(rndSea(p),rndSea(p+vec2(1.,0.)),b.x),mix(rndSea(p+vec2(0.,1.)),rndSea(p+1.),b.x),b.y);
 }\n`+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 z=seapos.xz;float t=time*.418;
 float a=surf(z*vec2(.411,1.13)+t*.28);
 float b=surf(z*vec2(.72,3.6)+vec2(t*.742,-t*.66)+a*1.3);
 float k=surf(z*.08+vec2(-t*.038,0.));
 float h=texture2D(reef,z/256.+.5+vec2(.0035*(a-.58),.003*(b-.5))).r;
 vec3 deep=mix(vec3(.005,.139,.261),vec3(.001,.312,.417),k);
 deep=mix(deep,vec3(.028,.553,.519),.89*h);
 float sun=smoothstep(.837,.989,b*.69+a*.31);
 float spark=sun*2.08+.081*smoothstep(.68,.987,a);
 vec3 tint=deep*(.916+.153*a+.131*b)+vec3(.056,.083,.079)*smoothstep(.46,.87,h)*b;
 diffuseColor.rgb=mix(tint,tint*vec3(.132,.225,.34),nightfall)+spark*vec3(.91,.99,1.)*(1.-.54*nightfall);
 `).replace('#include <fog_fragment>',`
 #include <fog_fragment>
 float seaHaze=smoothstep(.631,1.015,length((seapos.xz-vec2(0.,3.))/vec2(118.,96.)));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.585,.838,.931),vec3(.13,.241,.361),nightfall),seaHaze);
 `)
}
const lagoon=new T.Mesh(new T.PlaneGeometry(2500,2500,1,1),oceanMat)
lagoon.rotation.x=-F;lagoon.receiveShadow=true;lagoon.name='水面';scene.add(lagoon)
const hazeMat=new T.MeshLambertMaterial({color:0xfffbf3,emissive:0x544e49})
for(let o of mist.children)o.material=hazeMat
function atmosphere(t,n){
 clock.value=t;dusk.value=+n;arch.lit.emissiveIntensity=n?1.788:.451
 hazeMat.color.set(n?0x819cb9:0xfafaff);hazeMat.emissive.set(n?0x121e32:0x9ea8b3)
 mist.children.forEach((o,j)=>{let [x,y,z]=banks[j];o.position.x=x+sin(t*.043+j*2)*1.39;o.position.y=y+cos(t*.106+j)*.223;o.visible=mistOpen})
}
const carObjects=[engine,cinema,lounge],originalOffsets=[2.18,-.67,-5.50],positions=[]
const connectors=[0,1].map(()=>{let o=box(train,dark,0,0,0,1,.197,.177,.04);return o})
function setCars(d){
 carObjects.forEach((o,i)=>{
   let f=trainFrame(d,i);positions[i]=f;o.position.copy(f.base);o.quaternion.copy(f.q)
   anchors[i].value.compose(o.position,o.quaternion,v(1,1,1)).invert().premultiply(new T.Matrix4().makeTranslation(originalOffsets[i],0,0))
 })
 for(let j=0;j<2;j++){
 let c=connectors[j],a=v(j===0?0:-2.31,.975,0).applyQuaternion(carObjects[j].quaternion).add(carObjects[j].position),b=v(j===0?2.27:2.01,.975,0).applyQuaternion(carObjects[j+1].quaternion).add(carObjects[j+1].position)
 c.position.copy(a).lerp(b,.5);c.scale.x=a.distanceTo(b)+.12;c.quaternion.setFromUnitVectors(v(1,0,0),b.sub(a).normalize())
 }
}
function parts(d,t,s){
 setCars(d);move(d,positions);atmosphere(t,night)
 lever.rotation.z=.87-min(7.32,s)*.169
 needles.forEach((a,i)=>a.rotation.z=[-.56-s*.03,1.96-s*.232,.66+s*.085][i]+sin(d*5)*.024)
 vapour.forEach((a,k)=>{
 let f=(t*.422+k/26)%1,m=.49+f*1.676+.135*sin(k*1.24)
 let u=trainFrame(d-s*f*1.75,0)
 a.position.set(5.094-f*f*1.773+.084*sin(f*11)+f*.126*sin(7*k),3.908,f*.246*cos(f*9+k*.4)).applyQuaternion(u.q).add(u.base)
 a.position.y+=f*3.28
 a.material.opacity=.57*pow(1-f,1.27)*min(1,f*13);a.scale.set(m,m*1.36,m)})
 exhaust.visible=view!==3
}
// One continuous watercourse. The highlights travel down its actual surface.
for(const item of arch.root.children){
 const waterfall=item.name.startsWith('14'),hill=item.name.startsWith('06')
 if(!hill&&!waterfall)continue
 const m=item.material.clone()
 m.customProgramCacheKey=()=>item.name
 m.onBeforeCompile=shader=>{
  shader.uniforms.time=clock
  shader.vertexShader='varying vec3 land;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nland=position;')
  shader.fragmentShader='varying vec3 land;uniform float time;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(hill?`
    float e=land.y+.123*sin(land.x*.917+land.z*.241)+.093*sin(land.z*.74+land.x*.51);
    float stone=1.-smoothstep(.005,.131,diffuseColor.g-diffuseColor.r);
    float seam=smoothstep(-.545,.316,cos(e*3.16)+.4*sin(e*2.2));
    diffuseColor.rgb*=1.+stone*(seam*.238-.151);
    float line=1.-smoothstep(.04,.193,land.y+.049*sin(time*1.25+land.x+land.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.39,1.52,1.46),line*.93);
  `:`
    float along=land.z*.66-land.y;
    float r=sin(5.3*along-10.3*time+5.13*sin(land.x*8.));
    float g=cos(2.79*along-4.91*time+4.14*sin(land.x*18.1));
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.41,.89,1.23),vec3(1.58,2.,2.),.19+.74*smoothstep(.71,1.836,r+g));
  `))
 }
 item.material=m
}
