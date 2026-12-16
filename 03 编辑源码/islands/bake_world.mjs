import {buildWorld,clouds} from './coast.mjs'
import {point,markers as m,length as L,speedAt,trainFrame,frame,stopsAt} from './route.mjs'
import * as T from 'three'
import fs from 'node:fs'
const {root,river}=buildWorld()
console.log('river',river.length,river.at(-1))
const path=fs.openSync('scene.bin','w')
let list=[]
for(const item of [root,clouds()]){
 item.updateMatrixWorld()
 for(const o of item.children){
 let g=o.geometry.clone().applyMatrix4(o.matrixWorld)
 const {position:p,color:c,normal:n}=g.attributes
 let idx=Uint32Array.from(g.index.array)
 for(let a of [p.array,n.array,c.array,idx])fs.writeSync(path,Buffer.from(a.buffer))
 list.push({name:o.name,verts:p.count,n:idx.length})
 }}
console.log('triangles',list.reduce((s,x)=>s+x.n/3,0))
fs.closeSync(path)
fs.writeFileSync('groups.json',JSON.stringify(list))
let steps=[],d=0,i=0
while(d<L){
 let cars=[0,1,2].map(j=>{let f=trainFrame(d,j),p=f.base,q=f.q
 return [[p.x,-p.z,p.y],[q.w,q.x,-q.z,q.y],f.actual]})
 steps.push([d,cars])
 d+=speedAt(d)/24;i++
}
fs.writeFileSync('keys.json',JSON.stringify({steps,L,stopsAt}))
console.log(i,steps.at(-1)[0])

import {panel,advance,buckle,limit} from './cloth.mjs'
const panels=Array.from({length:16},(_,i)=>panel(i,i<12?1.718:1.216))
let states=steps.map(([d])=>{
 advance(panels,speedAt(d),speedAt(d+speedAt(d)/24),1/24)
 return {d,hems:panels.map(p=>p.x)}
})
fs.writeFileSync('trial.json',JSON.stringify({states,buckle,limit}))
