import {readFileSync as read,readdirSync as ls,existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const readText=p=>read(p,'utf8')
const files=dir=>ls(dir,{recursive:true}).filter(s=>/\.tsx?$/.test(s)).map(x=>join(dir,x))
const paths=[...files('src'),...files('workers')]
let roots=0
for(const file of paths){
 const s=readText(file)
 roots+=(s.match(/\bcreateRoot\(/g)||[]).length
 assert(!/\.innerHTML\s*=|dangerouslySetInnerHTML|\beval\(|window\.WMK5|@ts-(ignore|nocheck)|:\s*any\b|virtual:.+workflows/.test(s),file)
}
assert.equal(roots,1)
for(const cfg of ['app','workers','node'])assert(JSON.parse(readText('tsconfig.'+cfg+'.json')).compilerOptions.strict)
const methods=JSON.parse(readText('src/methods.ts').split(' = ')[1].split(' as const')[0])
assert.equal(Object.keys(methods).length,91)
const backend='../02-Apps-Script'
if(existsSync(backend)){
 const gs=ls(backend).filter(x=>x.endsWith('.gs')).map(x=>readText(join(backend,x)))
 const names=Array.from(readText(backend+'/20-ApiBridgeV5.gs').matchAll(/get (\w+)\(\)\{return \w+;/g),m=>m[1])
 assert.deepEqual(Object.keys(methods),names)
 for(const name of names){
  const line=gs.map(s=>s.match(new RegExp('function '+name+'\\s*\\(([^)]*)'))).find(Boolean)
  assert(line,name)
  assert.deepEqual(methods[name],line[1].split(',').map(s=>s.trim()).filter(Boolean),name)
 }
}
for(const p of ['.nojekyll','index.html','manifest.webmanifest','sw.js','v590/start.js','v590/style.css','v590/ai/engine.mjs','v590/ai/analyse.js','v590/ai/model.js','v590/ai/tha.traineddata.gz','v590/ai/eng.traineddata.gz','assets/pdfjs-5.6.205/pdf.worker.min.mjs','v590/fonts/sarabun-thai-400-normal.woff2','v590/THIRD-PARTY.txt'])assert(existsSync('dist/'+p),p)
console.log('Verified',paths.length,'TypeScript files, one React root,',Object.keys(methods).length,'API signatures and core assets')

const index=readText('dist/index.html'),bundle=readText('dist/v590/start.js')
const runtime=readText('dist/runtime-config.js')
assert(index.includes('./runtime-config.js?v=')&&index.includes('./v590/start.js?v='))
assert(!index.includes('LOCAL DEV')&&!bundle.includes('LOCAL DEV')&&!bundle.includes('Offline preview'))
assert(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.test(runtime))
assert(!existsSync('dist/.env')&&!existsSync('dist/src')&&!existsSync('dist/02-Apps-Script'))
const revision=process.env.GITHUB_SHA?.slice(0,12)
if(revision){
 assert(index.includes('start.js?v='+revision))
 assert(readText('dist/sw.js').includes('wmk-static-'+revision))
}
console.log('Production entry and cache verified')