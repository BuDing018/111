window.exportTrain=async()=>{
 parts(0,0,0);let out=train.clone()
 const skip=[]
 out.traverse(o=>{if(o.material===optical)o.material=glass;if(o.material?.baseFinish)o.material=o.material.baseFinish;if(o.geometry?.baseShape)o.geometry=o.geometry.baseShape;if(o.isSprite||o.isLight)skip.push(o); if(o.isMesh&&!o.geometry.index){o.geometry=mergeVertices(o.geometry,0.00004)} })
 skip.forEach(o=>o.removeFromParent())
 const bin=await new GLTFExporter().parseAsync(out,{binary:true,onlyVisible:true,trs:true})
 let l=document.createElement('a');l.href=URL.createObjectURL(new Blob([bin],{type:'model/gltf-binary'}));l.download='cinematic.glb';l.click();return bin.byteLength}
