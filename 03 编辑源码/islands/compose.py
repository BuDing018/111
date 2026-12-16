from pathlib import Path
s=Path('../edition3/end.js').read_text()
s=s[:s.index('const modes=')]+s[s.index('function invalidate()'):]
s=s[:s.index('function pose(k)')]+s[s.index('function render()'):s.index("const preferStill=")]+Path('controls.js').read_text()+s[s.index('function clean('):]
s=s.replace("on?'停车':'试车'","on?'停车':'发车'").replace('function clean(force){','function clean(force){closeMenu();')
s=s[:s.index(" if(hit){")]+''' if(hit){
 let t=hit.object;while(t.parent&&t.parent!==train)t=t.parent
 if(t===lounge)select(5);else if(t===cinema)select(4);else select(3)
 }else select(view===0?1:0)
 '''+s[s.index(' lastTap=0\n }else lastTap'):]
s=s.replace("if(e.key==='Escape'){if(hidden)","if(e.key==='Escape'){if(!menu.hidden)closeMenu();else if(hidden)")
s=s.replace("hint(W>750?'拖动旋转　·　滚轮缩放　·　双击车厢进入':'拖动旋转　·　双指缩放　·　双击车厢进入',5400)","locationName()")
s=s.replace('window.test={step:advanceTrain,','window.test={jump,positions,stopsAt,step:advanceTrain,')
s=s.replace("parts(distance,elapsed,velocity);render()},run","parts(distance,elapsed,velocity);render()},run")
s=s.replace("2280/Math.max", "2100/Math.max")
s=s.replace("if(large()>1.2)pixel(min(1.16,large()))","if(large()>1.15)pixel(min(1.085,large()))")
s=s.replace("el('orbit').innerHTML=icon('orbit','环视')","el('orbit').innerHTML=icon('orbit')")
Path('end.js').write_text(s)
s=Path('../edition3/base.html').read_text().replace('蒸汽电影列车 · 精装版 · 窗帘修正','云海环线').replace('正在装配逐帧号','正在搭建云海环线')
s=s.replace('DZH</small>',"云 海 环 线</small>").replace('<div id="hud">','<div id="veil"></div><div id="hud">')
s=s.replace('<button id="orbit" class="paper" title="自动环视" aria-label="自动环视"></button>','''<div id="stations">
<div id="places" class="paper" hidden></div>
<button id="stop" class="paper" aria-expanded="false" title="选择地点"></button></div>''')
s=s.replace('<button id="mood"','''<button id="dive" class="paper" title="从驾驶舱体验云海俯冲"></button><button id="cloud" class="paper dot" aria-label="切换云层" aria-pressed="true" title="切换云层"></button>
<button id="mood"''')
s=s.replace('<div id="optics">','''<div id="optics"><button id="orbit" class="paper dot" title="自动环视" aria-label="自动环视"></button>''')
s=s.replace('</style>',Path('surface.css').read_text()+'</style>')
Path('base.html').write_text(s)
