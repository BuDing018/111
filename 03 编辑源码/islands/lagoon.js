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
 setCars(d);move(d);atmosphere(t,night)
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
