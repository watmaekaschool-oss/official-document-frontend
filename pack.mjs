import {readFileSync as read,writeFileSync as write,copyFileSync as copy,readdirSync as list,mkdirSync as mkdir} from 'node:fs'
const dest='dist/v590/', lib='node_modules/'
const files={'alert.js':'sweetalert2/dist/sweetalert2.all.min.js','canvas.js':'html2canvas/dist/html2canvas.min.js','zip.js':'jszip/dist/jszip.min.js','pdf-lib.js':'pdf-lib/dist/pdf-lib.min.js'}
for(const [out,src] of Object.entries(files))copy(lib+src,dest+out)
let css=''
mkdir(dest+'fonts',{recursive:true})
for(const name of ['sarabun','noto-sans-thai']){
 const dir=lib+'@fontsource/'+name+'/'
 for(const file of list(dir+'files').filter(f=>/-(thai|latin)-[34567]00-normal.woff2$/.test(f))){
   const [,subset,weight]=file.match(/-(thai|latin)-(\d+)-normal/)
   copy(dir+'files/'+file,dest+'fonts/'+file)
   css+='\n@font-face{font-display:swap;font-family:"'+(name==='sarabun'?'Sarabun':'Noto Sans Thai')+'";font-weight:'+weight+';src:url(./fonts/'+file+') format("woff2");unicode-range:'+(subset==='thai'?'U+0E00-0E7F':'U+0000-00FF,U+2000-206F')+'}'
 }
}
write(dest+'style.css',css+'\n'+read('src/ui.css','utf8'))
let licenses=''
for(const name of ['firebase','@firebase/app','@firebase/auth','@firebase/database','@firebase/util','@firebase/logger','@firebase/component','tslib','idb','sweetalert2','html2canvas','jszip','pdf-lib','react','react-dom','tailwindcss','@fontsource/sarabun','@fontsource/noto-sans-thai','scheduler']){
 if(!list(lib).includes(name.split('/')[0]))continue
 const doc=list(lib+name).find(s=>/^(license|ofl)([.].*)?$/i.test(s))
 if(doc)licenses+='\n\n'+name+'\n'+read(lib+name+'/'+doc,'utf8')
}
write(dest+'THIRD-PARTY.txt',licenses)
write('dist/.nojekyll','')
import {transform} from 'esbuild'
for (const [entry,outfile] of Object.entries({'workers/sw.ts':'dist/sw.js'})){
 const result=await transform(read(entry,'utf8'),{loader:'ts',sourcefile:entry,format:'iife',target:'es2022',minify:true,legalComments:'inline'})
 write(outfile,result.code)
}

// Use one canonical ES module URL for both the entry and deferred screens.
const main=list(dest+'chunks').find(n=>/^main-[\w-]+\.js$/.test(n))
if(!main)throw Error('Missing main module')
write('dist/index.html',read('dist/index.html','utf8').replace('</head>','<link rel="modulepreload" href="./v590/chunks/'+main+'"></head>'))
write('dist/sw.js',read('dist/sw.js','utf8').replace('./v590/alert.js','./v590/alert.js').replace('wmk192.png"','wmk192.png","./v590/chunks/'+main+'"'))
// Refresh the browser cache when the GitHub Actions build changes.
if (/^[a-f0-9]{40}$/i.test(process.env.GITHUB_SHA || '')) {
 const revision = process.env.GITHUB_SHA.slice(0,12)
 for (const file of ['dist/index.html','dist/sw.js']) {
   const current=read(file,'utf8')
   const tagged=current.replace(/\?v=610\b/g,'?v='+revision)
     .replaceAll('wmk-static-610-r1','wmk-static-'+revision)
   write(file,tagged)
 }
}