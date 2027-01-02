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
assert(existsSync('src/Realtime.ts')&&existsSync('src/Sync.ts'))
assert(ls('dist/v590/chunks').some(n=>/^Realtime-.*[.]js$/.test(n)),'Missing Firebase module')
assert(!existsSync('dist/AppsScript')&&!existsSync('dist/upload.mjs'))
for(const cfg of ['app','workers','node'])assert(JSON.parse(readText('tsconfig.'+cfg+'.json')).compilerOptions.strict)
const methods=JSON.parse(readText('src/methods.ts').split(' = ')[1].split(' as const')[0])
assert.equal(Object.keys(methods).length,83)
const backend='../../AppsScript'
if(existsSync('../upload.mjs'))assert(existsSync(backend),'Extract AppsScript and GitHub together')
if(existsSync(backend)){
 for(const name of ['Index.html','Bridge.html'])assert(existsSync(join(backend,name)),'Missing '+name)
 const gs=ls(backend).filter(x=>x.endsWith('.gs')).map(x=>readText(join(backend,x)))
 assert.equal(gs.length,15,'Expected 15 Apps Script files')
 const names=Array.from(gs.join('\n').matchAll(/get (\w+)\(\)\{return \w+;/g),m=>m[1])
 assert.deepEqual(Object.keys(methods),names)
 for(const name of names){
  const line=gs.map(s=>s.match(new RegExp('function '+name+'\\s*\\(([^)]*)'))).find(Boolean)
  assert(line,name)
  assert.deepEqual(methods[name],line[1].split(',').map(s=>s.trim()).filter(Boolean),name)
 }
}
for(const p of ['.nojekyll','index.html','manifest.webmanifest','sw.js','v590/start.js','v590/style.css','assets/pdfjs-5.6.205/pdf.worker.min.mjs','v590/fonts/sarabun-thai-400-normal.woff2','v590/THIRD-PARTY.txt'])assert(existsSync('dist/'+p),p)
if(existsSync(backend))console.log('Matched all 83 APIs against the bundled Apps Script files.')
console.log('Verified',paths.length,'TypeScript files, one React root,',Object.keys(methods).length,'API signatures and core assets')

const index=readText('dist/index.html'),bundle=readText('dist/v590/start.js')+ls('dist/v590/chunks').map(f=>readText('dist/v590/chunks/'+f)).join('')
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
assert(!existsSync('dist/v590/ai'))
