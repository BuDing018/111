import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {point,frame,offset,markers as m,length as L,stopsAt,up,clamp,ease} from './route.mjs'
const {PI,sin,cos,sqrt,abs,min,max,pow}=Math,U=PI*2,F=PI*.5
const V=(...a)=>new T.Vector3(...a),side=[-1,1]
const milk=0xfff4d9,sand=0xead5b7,warm=0xfbf3e4,snow=0xfffefe,biscuit=0xd9bfa0,copper=0xb2783b,gold=0xe3ae57,bronze=0x866347,petrol=0x205363,peacock=0x31868b,deep=0x173746,seaGlass=0x86bcbe,light=0xffdc88,red=0xc74e36,wine=0x8c3c34
const stone=0xe6dfcd,green=0xc8ddc3,foam=0xeaf2e5
const col=c=>typeof c==='number'?new T.Color(c):c
let seed=1246
const random=()=>{seed=seed*16807%2147483647;return seed/2147483647},pick=a=>a[Math.floor(random()*a.length)]
const cube=new T.BoxGeometry(),cache=new Map()
function cached(name,fn){if(!cache.has(name))cache.set(name,fn());return cache.get(name)}
const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:8,specular:0x0c1112,side:T.DoubleSide})
const shiny=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.4,side:T.DoubleSide})
const lit=new T.MeshStandardMaterial({vertexColors:true,emissive:0xffa744,emissiveIntensity:.5,side:T.DoubleSide})
class Kit {
 constructor(name,parent){
 this.name=name;this.parent=parent;this.start()
 }
 start(){this.p=[];this.c=[];this.n=[];this.f=[]}
 apply(g,paint,p,q,scale){
 let a=g.attributes.position,b=g.attributes.normal,idx=g.index,i0=this.p.length/3
 let v=V(),normal=V(),sc=scale||V(1,1,1),clr=col(paint)
 for(let i=0;i<a.count;i++){
 v.fromBufferAttribute(a,i).multiply(sc)
 normal.fromBufferAttribute(b,i).divide(sc).normalize()
 if(q){v.applyQuaternion(q);normal.applyQuaternion(q)}
 v.add(p)
 this.p.push(v.x,v.y,v.z);this.n.push(normal.x,normal.y,normal.z)
 let color=typeof paint==='function'?paint(v,i):clr
 this.c.push(color.r,color.g,color.b)
 }
 if(idx){for(let i=0;i<idx.count;i++)this.f.push(i0+idx.array[i])}
 else for(let i=0;i<a.count;i++)this.f.push(i0+i)
 }
 box(color,p,width,height,depth,q,bevel=0){
 if(bevel)this.apply(cached([width,height,depth,bevel].join(),()=>new RoundedBoxGeometry(width,height,depth,1,bevel)),color,p,q)
 else this.apply(cube,color,p,q,V(width,height,depth))
 }
 orb(c,p,rx,ry=rx,rz=rx,d=1){
 this.apply(cached('o'+d,()=>{const g=new T.IcosahedronGeometry(1,d);if(!d)g.computeVertexNormals();return g}),c,p,null,V(rx,ry,rz))
 }
 cyl(c,p,r,h,top=r,segments=16,q){
 const ratio=Math.round(top/r*1000)*.001
 this.apply(cached('c'+segments+'|'+ratio,()=>new T.CylinderGeometry(ratio,1,1,segments)),c,p,q,V(r,h,r))
 }
 rod(c,a,b,r,n=8,r1=r){const dir=b.clone().sub(a);this.cyl(c,a.clone().lerp(b,.5),r,dir.length(),r1,n,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))}
 ring(c,p,r,t,normal=V(0,0,1),n=40){this.apply(cached('r'+[r,t,n],()=>new T.TorusGeometry(r,t,6,n)),c,p,new T.Quaternion().setFromUnitVectors(V(0,0,1),normal))}
 // A grid of points, with a separate normal at each side of a hard edge.
 grid(rows,cols,fn,paint,reverse=false){
 let p=[],idx=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
 let v=fn(i/rows,j/cols,i,j);p.push(v.x,v.y,v.z)
 if(i&&j){
 const d=i*(cols+1)+j,c=d-1,b=d-cols-1,a=b-1
 if(!reverse)idx.push(a,c,d,d,b,a);else idx.push(a,b,d,d,c,a)
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();this.apply(g,paint,V())
 }
 finish(material=mat){
 if(!this.p.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
 g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
 g.setIndex(this.f)
 const mesh=new T.Mesh(g,material);mesh.name=this.name
 mesh.receiveShadow=mesh.castShadow=true;this.parent.add(mesh)
 this.start();return mesh
 }
}
function rail(root){
 const ways=new Kit('01 · 路基与枕木',root),metal=new Kit('02 · 钢轨和金属压边',root),piers=new Kit('03 · 跨海连续拱桥',root),brace=new Kit('04 · 云端钢架',root),lumen=new Kit('05 · 路灯',root)
 const count=Math.ceil(L/.36),samples=Array.from({length:count+1},(_,i)=>frame(L*i/count))
 function sweep(K,color,w,t,z,y){
 const shape=[[-w,-t],[w,-t],[w,t],[-w,t]].map(([x,h])=>[z+x/2,y+h/2])
 for(let j=0;j<4;j++)K.grid(count,1,(a,b,i,k)=>{let [z,y]=shape[(j+k)%4];return offset(samples[i],0,y,z)},color,true)
 }
 sweep(ways,0x6f726e,3.64,.33,0,-.49)
 for(let s of side){
 sweep(ways,petrol,.17,.42,1.79*s,-.5)
 sweep(metal,gold,.086,.077,1.89*s,-.386)
 sweep(metal,copper,.105,.07,1.89*s,-.68)
 sweep(metal,deep,.146,.157,1.125*s,-.114)
 sweep(metal,0xe4ccb0,.203,.055,1.125*s,-.0275)
 }
 const N=Math.ceil(L/.57)
 for(let j=0;j<N;j++){
 const f=frame(L*j/N)
 ways.box(pick([0x86593f,0xa57551,0x996745]),offset(f,0,-.257),.254,.145,3.28,f.q)
 }
 for(let k=0;k<86;k++){
 const d=k*L/86
 if(d>m.cross-1&&d<m.bore+2||d>stopsAt.station-9&&d<stopsAt.station+9||abs(d-stopsAt.gate)<2||d>m.rim&&d<m.foot)continue
 const f=frame(d)
 for(let s of side){
 const P=(h)=>offset(f,0,h,2.237*s)
 ways.box(petrol,offset(f,0,-.454,2.035*s),.34,.189,.682,f.q)
 metal.box(gold,offset(f,0,-.363,2.035*s),.36,.026,.7,f.q)
 ways.rod(petrol,P(-.41),P(.805),.069,7,.045)
 metal.rod(gold,P(.74),P(.913),.064,7,.141)
 lumen.rod(light,P(.91),P(1.19),.113,6,.149)
 ways.rod(deep,P(1.19),P(1.329),.177,7,.024)
 }}
 // Arch crowns follow the deck. Keep an entire bay clear above the underpass.
 const sections=[[0,36,7],[36,81,6],[81,122,5],[122,139.1,2],[139.1,154.1,1],[154.1,174,2],[188,235,5],[235,264,3],[264,281,2],[281,303,2],[384,415,5],[415,L,23]]
 function pier(d){
 const {p}=frame(d),f=frame(d);let h=p.y-.56
 let q=new T.Quaternion().setFromAxisAngle(up,-Math.atan2(f.x.z,f.x.x))
 const pos=y=>V(p.x,y,p.z)
 let w=h>6?1.13:.81
 piers.box(stone,pos(h*.5-.2),w,h+.39,2.5,q)
 piers.box(biscuit,pos(.17),w+.45,.61,2.98,q)
 piers.box(milk,pos(.56),w+.59,.16,3.16,q)
 piers.box(warm,pos(h-.2),w+.37,.45,3.02,q)
 if(h>6){piers.box(sand,pos(h*.65),w+.07,.37,2.75,q);piers.box(milk,pos(h*.65+.2),w+.245,.13,2.865,q)}
 }
 for(let [a,b,n]of sections){
 for(let j=0;j<n;j++){
 let d0=a+(b-a)*j/n,d1=d0+(b-a)/n
 pier(d0)
 const depth=min(4.8,(d1-d0)*.433,(min(point(d0).y,point(d1).y)-1.28)*.72)
 const arch=(u,z,k,lip=0)=>{
 let ang=PI*u,f=frame(d0+(d1-d0)*(.5-.5*cos(ang)))
 let P=offset(f,0,-.605,z)
 P.y-=k*(.322+depth*(1-sin(ang))+lip)
 return P}
 for(let s of side){
 piers.grid(16,1,(a,b)=>arch(a,1.21*s,b),sand,s<0)
 piers.grid(16,1,(a,b)=>arch(a,1.275*s,1,-.198*(1-b)),milk,s<0)
 }
 piers.grid(16,1,(a,b)=>arch(a,2.46*b-1.23,1),biscuit,true)
 }
 }
 // Narrow open trusses descend in a separate corridor.
 let last
 for(let i=0;i<=11;i++){
 const d=303+(384-303)*i/11,f=frame(d),top=offset(f,0,-.54),h=top.y
 const at=(s,h0)=>{let p=top.clone().addScaledVector(f.z,s*1.052);p.y=h0;return p}
 if(i>0&&i<11){
 for(let s of side){
 brace.rod(petrol,at(s,-.13),at(s,h),.183,8,.128)
 piers.cyl(milk,at(s,.15),.476,.79,.434,10)
 }
 let num=Math.ceil(h/4.6)
 for(let k=0;k<num;k++){
 const lo=h*k/num,hi=h*(k+1)/num
 brace.rod(peacock,at(-1,lo),at(1,lo),.072,6)
 brace.rod(petrol,at(k%2?1:-1,lo),at(k%2?-1:1,hi),.07,6)
 }
 }
 if(last)for(let s of side){
 const x=last(s),y=at(s,h);x.y-=.523;y.y-=.523
 brace.rod(bronze,x,y,.124,6)
 const x1=x.clone().add(V(0,-.85,0)),y1=y.clone().add(V(0,-.85,0))
 brace.rod(petrol,x1,y1,.116)
 for(let k=0;k<6;k++)brace.rod(bronze,(k%2?x:x1).clone().lerp(k%2?y:y1,k/6),(k%2?x1:x).clone().lerp(k%2?y1:y,(k+1)/6),.055,6)
 }
 last=s=>at(s,h)
 }
 ways.finish();metal.finish(shiny);piers.finish();brace.finish();lumen.finish(lit)
}
function relief(root){
 const islands=new Kit('06 · 石灰岩群岛',root),grove=new Kit('07 · 松林与灌木',root),tunnel=new Kit('08 · 山洞和洞口',root)
 const route=Array.from({length:Math.ceil(L/.48)},(_,i)=>point(i*.48))
 // Terrain profiles follow the selected bird's-eye plate. Heights are in train units.
 const sites=[
 [-38.6,36,13.7,8,2.32,.64,27],[-30,32,6,5,3.73,.34,12],
 [-26,8,20,15,13.6,.6,125],[-32,16,13,9,10.1,.27,82],[-18,12,10,11,15.5,.38,61],[-34,0,6,9,12.7,.18,40],
 [-4,-19,18,15,21.36,.62,83],[-9,-26,12,10,17,.39,25],[5,-18,9,11,18.2,.42,26],
 [33,-33,14,13,31.13,.57,58],[28,-30,10,12,24,.28,15],[40,-36,8,11,24.6,.43,16],
 [34,11,14,13,7.32,.48,66],[31.2,8,8,8,15.35,.38,35],[41,13,9,12,10.14,.23,57],[25,12,10,8,6.9,.35,38],
 [-69,-12,16,15,18.3,.12,44],[-77,-16,9,11,21,.083,21],[-62,-19,11,11,13.9,.081,15],
 [-73,27,6,4,3.4,.25,12],[-62,24,7,5,2.6,.22,12],[0,32,4,2.7,1.39,.32,5],
 [49,48,6.4,4.4,2.9,.19,13],[72,17,9,7,6.3,.23,17],[77,9,6,6,4.64,.29,10],
 [-70,56,7,4,3.56,.22,12],[-52,68,7.6,5.4,3,.15,16],[-21,65,5,3,2.6,.27,9],
 [8,-55,8,8,6.9,.12,8],[17,-58,7,8,10.4,.21,10],[-42,-39,8,8,8.37,.21,14],
 [69,-48,10,9,14,.178,13],[75,-38,6,6,7,.21,6],[-20,-49,7,8,6,.2,11]
 ]
 const forest=[0x137062,0x27854a,0x6aac54,0xacc84c,0x075b54,0x87ae41,0x518344]
 function tree(x,y,z,size){
 let r=size*(.215+.097*random()),c=pick(forest)
 grove.cyl(bronze,V(x,y+size*.135,z),r*.176,size*.45,r*.142,6)
 if(random()<.72){
 grove.cyl(c,V(x,y+size*.485,z),r,size*.72,.025,8)
 grove.cyl(col(c).multiplyScalar(1.141),V(x,y+size*.726,z),r*.785,size*.617,.006,8)
 }else{
 grove.orb(c,V(x,y+size*.495,z),r*1.33,size*.413,r*1.22,0)
 grove.orb(col(c).multiplyScalar(1.087),V(x+.22*r,y+size*.656,z-.37*r),r*.825,size*.28,r,0)
 }
 }
 const spots=[]
 for(let k=0;k<sites.length;k++){
 const [x,z,rx,rz,H,flat,count]=sites[k],phase=3.926*k
 const near=route.filter(q=>abs(q.x-x)<rx*1.34+4&&abs(q.z-z)<rz*1.34+4)
 function pos(a,u){
 let tilt=sin(3*a+phase)*.069+.076*sin(5*a-1.734*k)+.035*sin(a*9+2*k)+.019*sin(13*a+k)
 let r=u*(1+tilt*(.69+.31*u)+.013*sin(u*25+phase))
 let X=x+rx*r*cos(a),Z=z+rz*r*sin(a)
 let t=clamp((u-flat)/(1-flat))
 let y=H*(1-pow(t,1.83))+.094*H*t*(1-t)*(sin(a*6.0+phase+u)+sin(12*u+a*3))+min(.39,.07*H)*sin(.899*X+.21*Z)*sin(.719*Z)*ease(t*3)
 y-=.81*ease((t-.96)*25)
 for(const p of near)if(p.y<y+.88){
 let d=(p.x-X)**2+(p.z-Z)**2
 if(d<19)y=min(y,p.y-.88+max(0,sqrt(d)-3.17)*5)
 }
 return V(X,y,Z)
 }
 const rings=H>8?23:11,segs=H>8?48:28
 const tint=pick([0xb3d54b,0x97ca48,0xc3d855,0x99bc50,0xabcc3c])
 const rock=col(pick([0xe0cb9e,0xdec79d,0xd9c49e,0xe2c995]))
 islands.grid(rings,segs,(u,a)=>pos(U*a,u),(p,i)=>{
 let u=Math.floor(i/(segs+1))/rings
 let patches=.39*sin(.641*p.x-.284*p.z)+.238*cos(.924*p.y-.653*p.x)+.216*sin(p.z*1.35)
 let steep=clamp((H-11)/8)
 let grass=1-ease((u-flat-.118-(.265+.104*patches)*(1-steep)-.235*patches)/.196)
 grass=max(grass,ease((patches-.284)*3)*.78,1-ease((H-3.2)*.53))
 let c=rock.clone().lerp(col(tint),grass)
 c.multiplyScalar(1+grass*.176*patches)
 c.multiplyScalar((.741+.28*ease(p.y/H*1.32))*(1+.025*cos(p.x*2.7+p.z*1.7+p.y)))
 if(p.y<.76)c.lerp(col(0xf9e9c9),.75)
 return c
 },true)
 for(let i=0;i<count*2.29;i++){
 const a=random()*U,u=.09+random()*.868,p=pos(a,u),X=p.x,Z=p.z
 if(p.y<.44||near.some(q=>Math.hypot(q.x-X,q.z-Z)<3.43&&p.y+3.6>q.y))continue
 if(k<2&&X< -34&&Z>30&&Z<39||X<6&&X> -13&&Z< -18&&Z> -27||X>27&&X<40&&Z< -31&&Z> -40||abs(X-31)<2.37&&Z>7&&Z<20||abs(Z-9)<4.05&&abs(X+24)<9)continue
 if(sites.some(([a,b,r,h,y,s],j)=>j!==k&&y>p.y+1&&Math.hypot((X-a)/r,(Z-b)/h)<s+.21))continue
 if(random()<.361){
 let r=.31+.77*random()
 grove.orb(pick([stone,0x689638,0xbcd24a,0x5d9046,0xb9ce5c,0x759e27,0xf6c35d]),p,r,r*.94,r,0)
 }else tree(X,p.y-.15,Z,(1.02+random()*2.437)*(H<5?.655:1))
 }
 }
 // Real bore through the forest ridge, clear radius of 2.62 and crown of 6.15.
 const y0=17,z0=9
 tunnel.box(stone,V(-24,14.7,z0),14,3.13,9)
 for(let s of side){
 tunnel.box(stone,V(-24,18,z0+s*3.68),14,5.94,2.14)
 const x=-24+s*7
 tunnel.box(warm,V(x,18.06,z0+3.56),1.13,5.96,1.8,null,.09)
 tunnel.box(warm,V(x,18.06,z0-3.56),1.13,5.96,1.8,null,.09)
 for(let sign of side)for(let yy of [16.5,20.5])tunnel.box(milk,V(x,yy,z0+sign*3.58),1.44,.43,1.96,null,.056)
 for(let j=0;j<19;j++){
 let a=(j+.5)*PI/19
 tunnel.box(j===9?sand:milk,V(x,20.5+3.024*sin(a),z0+3.024*cos(a)),1.28,.535,j===9?1.2:.883,new T.Quaternion().setFromAxisAngle(V(1,0,0),-a),.024)
 }}
 tunnel.grid(2,28,(t,u)=>V(-31+t*14,20.5+2.635*sin(u*PI),z0+2.635*cos(u*PI)),0x857665)
 for(let i=0;i<7;i++){
 let a=i*PI/6
 tunnel.box(stone,V(-24,20.5+3.539*sin(a),z0+3.539*cos(a)),13.955,2.048,1.79,new T.Quaternion().setFromAxisAngle(V(1,0,0),-a))
 }
 tunnel.box(stone,V(-24,23.89,9),13.86,1.39,8.78,null,.66)
 tunnel.box(0xaecb4f,V(-24,24.26,9),14.17,.952,9.21,null,.44)
 for(let s of side){
 for(let i=0;i<13;i++){
 const x=-30+i+random()*.3
 const y=13.36+random()*1.167,z=9+s*(5.34+random()*.82)
 const r=1.63+random()*1.4,h0=9.95+.791*sin(i*.44)
 islands.orb(pick([0xe6cda3,0xe8d4a7,0xd2bd91]),V(x,y,z),r,h0,2.245,1)
 grove.orb(pick([0x87b73b,0xacc952,0x9bc743]),V(x,y+h0-.414,z),r,1.26,2.26,1)
 if(i%3===0)tree(x,y+h0+.38,z,1.4+random()*2.45)
 for(let j=0;j<9;j++){
  let t=random()*1.6
  grove.orb(pick([0x648b26,0x699637,0xa8c543,0x7db03d]),V(x+random()-.5,y+h0*sin(t),z+2.225*cos(t)*s),.49,.711,.53,0)
 }
 }}
 for(let j=0;j<22;j++)tree(-30+random()*12,24.62,5.4+random()*7.2,1.26+random()*1.98)
 for(let a of [-30,-27,-21,-18])for(let s of side)tunnel.orb(light,V(a,20.13,z0+2.52*s),.119,.177,.153)
 islands.finish();grove.finish();tunnel.finish()
 return sites
}
function buildings(root){
 const house=new Kit('09 · 望海灯塔',root),trim=new Kit('10 · 铜饰与镜环',root),station=new Kit('11 · 云间站',root),observ=new Kit('12 · 天文台',root),lamp=new Kit('13 · 窗灯',root)
 function platform(k,x,y,z,w,d){
 k.box(sand,V(x,y-.487,z),w,.76,d,null,.145)
 k.box(milk,V(x,y-.126,z),w+.17,.286,d+.16,null,.11)
 k.box(gold,V(x,y+.025,z+d/2-.266),w-.16,.039,.115)
 for(let i=0;i<w-1;i++)k.box(biscuit,V(x-w*.5+1+i,y+.027,z+d/2-.55),.62,.03,.09)
 }
 platform(house,-38.5,3.07,32.44,13.4,5.48)
 const lx=-42,lz=32.19,at=(y,x=0,z=0)=>V(lx+x,y,lz+z)
 house.cyl(sand,at(3.17),2.29,1.1,2.15,28)
 for(let i=0;i<5;i++)house.cyl(i%2?red:milk,at(4.48+1.63*i),1.765-.132*i,1.63,1.633-.132*i,32)
 for(let i=0;i<4;i++)house.box(petrol,at(4.53+i*2,0,1.733-.16*i),.384,.783,.174,null,.072)
 house.cyl(petrol,at(11.96),1.33,.66,1.93,28)
 trim.cyl(gold,at(12.35),1.946,.177,1.946,28)
 lamp.cyl(light,at(13.38),1.16,2,1.16,24)
 for(let j=0;j<12;j++){
 let x=cos(j*U/12),z=sin(j*U/12)
 house.cyl(deep,at(13.38,1.16*x,1.16*z),.072,2.06,.072,8)
 trim.cyl(copper,at(12.94,1.77*x,1.77*z),.045,1.14,.045,6)}
 trim.ring(gold,at(13.54),1.77,.057,up)
 house.cyl(wine,at(14.837),1.608,1.03,.13,20)
 for(let s of side){let p=at(15.53,s*.69,0)
 trim.cyl(gold,p,.712,.21,.712,28,new T.Quaternion().setFromAxisAngle(V(1,0,0),F))
 for(let i=0;i<5;i++)house.cyl(deep,p.clone().add(V(.407*cos(i*U/5),.407*sin(i*U/5),.113)),.156,.039,.156,9,new T.Quaternion().setFromAxisAngle(V(1,0,0),F))
 }
 house.box(warm,at(4.38,6.18),5.961,2.67,3.26,null,.11)
 for(let s of side)house.box(red,at(6.13,6.18,s*.96),6.39,.315,2.26,new T.Quaternion().setFromAxisAngle(V(1,0,0),s*.47))
 for(let j=0;j<3;j++)house.box(petrol,at(4.42,4.41+j*1.74,1.68),.942,1.41,.146)
 house.finish()
 const sx=-4,sz=-24,spot=(x,y,z)=>V(x+sx,y+22.26,z+sz)
 platform(station,sx,22.25,-22.93,18.29,6.27)
 station.box(warm,spot(0,2.146,0),14.8,4.227,4.17,null,.16)
 station.box(sand,spot(0,.424,.12),15,.845,4.26)
 for(let j=-4;j<=4;j++){
 let x=j*1.598
 station.box(petrol,spot(x,1.87,2.143),1.281,3.54,.128,null,.09)
 lamp.box(light,spot(x,1.923,2.228),1.073,3.04,.11,null,.08)
 station.box(peacock,spot(x,1.88,2.31),.119,3.25,.081)
 station.box(peacock,spot(x,2.808,2.31),1.162,.119,.081)
 trim.cyl(gold,spot(x+.792,1.9,3.33),.096,3.73,.069,10)
 }
 station.box(petrol,spot(0,3.71,3),16,.224,2.1)
 trim.box(gold,spot(0,3.79,4.01),16,.18,.109)
 for(let s of side)station.box(peacock,spot(0,4.654,s*1.277),16.06,.35,2.91,new T.Quaternion().setFromAxisAngle(V(1,0,0),s*.42),.077)
 station.grid(1,30,(u,t)=>spot(2.28*cos(t*PI),4.14+2.25*sin(t*PI),u*5.43-2.448),petrol)
 for(let z of [-2.44,-1.15,.14,1.43,2.88]){
 for(let i=0;i<20;i++){
 const edge=k=>spot(2.31*cos(k*PI/20),4.14+2.291*sin(k*PI/20),z)
 trim.rod(gold,edge(i),edge(i+1),.069)
 }}
 const face=spot(0,4.35,3.036),axis=V(0,0,1)
 station.cyl(petrol,face,1.985,.35,1.985,36,new T.Quaternion().setFromAxisAngle(V(1,0,0),F))
 const clock=spot(0,4.608,3.241)
 station.cyl(milk,clock,1.196,.119,1.196,36,new T.Quaternion().setFromAxisAngle(V(1,0,0),F))
 trim.ring(gold,clock,1.21,.101)
 for(let i=0;i<12;i++)station.orb(bronze,clock.clone().add(V(.958*cos(i*PI/6),.958*sin(i*PI/6),.091)),.081,.081,.041,0)
 for(let j of [-1,1])station.rod(deep,clock.clone().add(V(0,0,.101)),clock.clone().add(V(.61*j,j>0?.68:.275,.107)),.075,8)
 station.finish()
 const gate=frame(stopsAt.gate),g=offset(gate,0,2.672)
 trim.ring(copper,g,4.432,.497,gate.x,64)
 for(let s of side){
 let c=g.clone().addScaledVector(gate.x,s*.415)
 trim.ring(petrol,c,4.408,.275,gate.x,64)
 trim.ring(gold,c.clone().addScaledVector(gate.x,s*.187),4.591,.096,gate.x,64)
 for(let j=0;j<44;j++)lamp.orb(light,c.clone().addScaledVector(gate.z,4.34*cos(U*j/44)).addScaledVector(gate.y,4.34*sin(U*j/44)).addScaledVector(gate.x,s*.269),.086,.105,.086,0)
 }
 const O=(y,x=0,z=0)=>V(33+x,32+y,-37.14+z)
 platform(observ,33,32.033,-36.345,12.36,6.987)
 observ.cyl(stone,O(0),4.81,1.37,4.71,40)
 observ.cyl(warm,O(1.982),3.723,3.15,3.723,40)
 for(let i=0;i<18;i++){
 let a=i*U/18
 observ.cyl(petrol,O(2.27,3.645*sin(a),3.645*cos(a)),.417,2.45,.417,10)
 lamp.cyl(light,O(2.23,3.789*sin(a),3.789*cos(a)),.335,2.099,.335,9)
 }
 trim.cyl(gold,O(3.697),4.156,.297,4.102,48)
 const dome=(a,t)=>O(3.837+3.667*sin(t),3.997*cos(t)*cos(a),3.997*cos(t)*sin(a))
 observ.grid(42,18,(a,b)=>dome(U*a,F*b),peacock)
 for(let j=0;j<14;j++)for(let k=0;k<10;k++)trim.rod(gold,dome(U*j/14,k*F/10),dome(U*j/14,(k+1)*F/10),.064,6)
 trim.cyl(gold,O(7.611),.68,.64,.26)
 trim.ring(gold,O(8.555),.94,.086)
 trim.ring(gold,O(8.555),.94,.065,V(.51,.4,.86).normalize())
 trim.orb(gold,O(8.555),.277)
 const barrel=O(7.329,5.04,2.94),dir=V(.753,.414,.443).normalize()
 trim.rod(copper,O(5.033,1.064,.926),barrel,.415,20,.558)
 trim.rod(gold,barrel,barrel.clone().addScaledVector(dir,.42),.677,24)
 observ.rod(deep,barrel.clone().addScaledVector(dir,.4),barrel.clone().addScaledVector(dir,.45),.537,24)
 observ.finish();trim.finish(shiny);lamp.finish(lit)
}
function cascade(root){
 const stream=new Kit('14 · 瀑布水道',root),fx=new Kit('15 · 浪花和小帆船',root)
 const terrain=root.getObjectByName('06 · 石灰岩群岛')
 const geom=terrain.geometry,buffer=geom.attributes.position.array,faces=geom.index.array,patch=[]
 for(let i=0;i<faces.length;i+=3){
 const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3
 if(max(buffer[a],buffer[b],buffer[c])<29||min(buffer[a],buffer[b],buffer[c])>34||max(buffer[a+2],buffer[b+2],buffer[c+2])<6||min(buffer[a+2],buffer[b+2],buffer[c+2])>29)continue
 const x=buffer[a],z=buffer[a+2],dx=buffer[b]-x,dz=buffer[b+2]-z,ex=buffer[c]-x,ez=buffer[c+2]-z,den=dx*ez-dz*ex
 if(abs(den)<.0000001)continue
 patch.push({x,z,dx,dz,ex,ez,den,ay:buffer[a+1],by:buffer[b+1],cy:buffer[c+1]})
 }
 function ground(x,z){
 let y=-1
 for(const a of patch){
 const xx=x-a.x,zz=z-a.z,u=(xx*a.ez-zz*a.ex)/a.den
 if(u<0||u>1)continue
 const w=(zz*a.dx-xx*a.dz)/a.den
 if(w<0||u+w>1)continue
 y=max(y,a.ay*(1-u-w)+u*a.by+w*a.cy)
 }
 return y
 }
 const pts=[]
 for(let j=0;j<=150;j++){
 let z=7.18+j*.15,x=31.4+.31*sin(j*.136)
 const y=ground(x,z)
 pts.push(V(x,max(0,y+.135),z))
 if(y<.02)break
 }
 const width=2.35
 function step(a,b){
 let i=a*(pts.length-1),p=pts[Math.floor(i)].clone().lerp(pts[min(pts.length-1,Math.ceil(i))],i%1);p.x+=width*(b-.5)
 p.y=ground(p.x,p.z)+.162
 p.z+=.125
 p.y=max(.12,p.y)
 return p
 }
 stream.grid(pts.length-1,8,step,0x5cc6ff)
 for(let i=0;i<8;i++)for(let j=0;j<pts.length-1;j++){
 let a=step(j/(pts.length-1),i/7),b=step((j+1)/(pts.length-1),i/7)
 stream.rod(i%3===0?snow:0xa3edee,a,b,i%3===0?.052:.048,5)}
 const last=pts.at(-1)
 for(let i=0;i<40;i++)fx.orb(snow,last.clone().add(V(random()*2.95-1.4,.22*random(),random()*1.6)),.31,.276,.421,1)
 for(let [x,z,s] of [[11,31,1],[-16,42,.715],[16,-3,.63],[52,5,.78],[-54,17,.78],[67,35,1.09],[-2,39,.72]]){
 fx.orb(copper,V(x,.119,z),1.18*s,.328*s,.421*s,1)
 fx.rod(bronze,V(x,.18,z),V(x,2.411*s,z),.047,6)
 for(let a of side){
 fx.grid(1,1,(u,b)=>V(x+b*(1-u)*s*a*.867,.391*s+u*s*(a>0?1.438:2.069),z+.04),a>0?milk:snow)
 }}
 stream.finish();fx.finish()
 return pts
}
export function buildWorld(){
 seed=1246
 const root=new T.Group();root.name='云海群岛'
 rail(root)
 const islands=relief(root);buildings(root)
 const river=cascade(root)
 return {root,islands,river,lit}
}
export const banks=[
 [-70,15,-1,7.76],[-56,12,-21,4.58],[-35,18,-36,6.8],[-12,28,-35,7],[11,21,-37,5.83],
 [-3,13,-5,9.4],[16,30,-41,7.33],[35,23,-19,8.45],[43,29,-39,4.6],
 [52,18,1,6.43],[69,19,1,6.8],[56,23,-6,5.4],[67,22,-5,5.26],[59,21,-13,5.62],[55,26,-21,5.2],[76,14,10,6.6],[76,13,17,11.41],[-9,4,67,8.2],
 [19,4,63,9.41],[77,5,40,6.47],[-65,8,58,6.71],[-84,6,24,5.72],
 [-41,13,-27,7.7],[-61,9,-37,11.22],[88,10,-27,8.44]
]
export function clouds(){
 seed=4112
 const root=new T.Group();root.name='云团'
 for(let [x,y,z,r] of banks){
 const m=new Kit('云',root)
 for(let j=0;j<17;j++){
 let a=random()*U,q=j<3?0:(.31+.72*random()),d=(j<3?.63:.22+.33*random())*r
 m.orb(0xfffcf5,V(q*r*cos(a),(.11+random()*.2-q*.212)*r,.5*q*r*sin(a)),d*1.11,d*(j<3?.73:.595),d*.89,2)
 }
 let o=m.finish();o.castShadow=o.receiveShadow=false;o.position.set(x,y,z)
 }
 return root
}
