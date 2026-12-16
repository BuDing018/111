from pathlib import Path
s=Path('../edition3/main.js').read_text()
s=s[:s.index('const tracks=')]+s[s.index('function environment()'):]
s=s[:s.index('function parts(')]+Path('lagoon.js').read_text()
s=s.replace('const data=baker?', 'const data=baker?').replace('function softShadows(){','''const anchors=[engine,cinema,lounge].map(()=>({value:new T.Matrix4()}))
function softShadows(){''')
s=s.replace('const all=[],bases=new Map(),details=[]','const all=[],cacheByCar=anchors.map(()=>new Map())')
s=s.replace('  let old=o.geometry','''  let parent=o
  while(parent.parent&&parent.parent!==train)parent=parent.parent
  const car=max(0,[engine,cinema,lounge].indexOf(parent)),bases=cacheByCar[car]
  let old=o.geometry''')
s=s.replace('q.uniforms.shelter={value:field}','q.uniforms.shelter={value:field};q.uniforms.bakeTransform=anchors[car]').replace("q.vertexShader='attribute", "q.vertexShader='uniform mat4 bakeTransform;attribute").replace('fpos=(modelMatrix*','fpos=(bakeTransform*modelMatrix*').replace('fdir=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz','fdir=mat3(bakeTransform)*(vec4(normalMatrix*normal,0.)*viewMatrix).xyz')
s=s.replace('const scene=new T.Scene(), cam=new T.PerspectiveCamera(35,1,.029,242)','const scene=new T.Scene(), cam=new T.PerspectiveCamera(35,1,.046,1800)')
s=s.replace('new T.SphereGeometry(170,','new T.SphereGeometry(1360,')
s=s.replace('key.position.set(8,10,4.2);back.position.set(-6,5,-5)','key.position.set(-66,116,57);back.position.set(24,8,-35)').replace('left:-8.7,right:8.7,bottom:-6,top:6,near:.1,far:32','left:-99,right:99,bottom:-97,top:97,near:10,far:296').replace('key.shadow.normalBias=.012','key.shadow.normalBias=.071').replace('n?1.04:2.08','n?.85:1.021').replace('n?.419:1.91','n?.667:1.636').replace('n?.18:.31','n?.315:.638').replace('n?.361:.715','n?.31:.558').replace('0xffe7d4','0xc4e4ed').replace('0x776286','0x314b66')
s=s.replace('vec3 c=texture2D(tex,uv).rgb;',"""vec3 c=texture2D(tex,uv).rgb;
 c=mix(vec3(.765,.887,.93),c,smoothstep(-.01,.27,d.y));
 c=mix(c,vec3(.361,.716,.871),smoothstep(.15,.8,d.y)*.296);""")
Path("main.js").write_text(s)
s=s.replace('function move(d){','function move(d,locs){').replace('gr.rotation.z=-d/r+', 'gr.rotation.z=-(locs?locs[gr.parent===cinema?1:gr.parent===lounge?2:0].actual:d)/r+').replace('setCars(d);move(d);','setCars(d);move(d,positions);')
s=s.replace('0xfff9f0,0xeeb493','0xeefaff,0xced9ff').replace('n?.315:.638','n?.342:1.181').replace('n?.667:1.636','n?.619:2.018').replace('0xffe3c9','0xfff0d4').replace('n?.85:1.021','n?.843:1.138').replace('vec3(.765,.887,.93)','vec3(.585,.838,.931)')
Path('main.js').write_text(s)
