const fs=require('fs'),read=s=>fs.readFileSync(s,'utf8')
const code=require('esbuild').buildSync({stdin:{contents:(process.env.DEV?'window.keepEditable=true;':'')+read('main.js')+read('end.js')+(process.env.DEV?read('dev.js'):''),resolveDir:process.cwd()},bundle:true,write:false,minify:true,legalComments:'inline',platform:'browser',target:'es2020'}).outputFiles[0].text
const html=read('base.html').replace('__CODE__',()=>code).replace('__AO__',fs.existsSync('ambient.txt')?read('ambient.txt').replace(/\s/g,''):'').replace('__FIELD__',fs.existsSync('field.txt')?read('field.txt').replace(/\s/g,''):'').replace('__AIR__',fs.readFileSync('air.jpg').toString('base64')).replace('__POSTER__',fs.existsSync('cover.jpg')?fs.readFileSync('cover.jpg').toString('base64'):'').replace('</html>',()=>'<\x21--\n'+read('node_modules/three/LICENSE')+'\n--></html>')
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/DZH-逐帧号-云海环线.html',html)
