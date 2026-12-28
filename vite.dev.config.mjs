import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {readFileSync} from 'node:fs'
const fonts=readFileSync('dist/v590/style.css','utf8').split('\n').filter(l=>l.startsWith('@font-face')).join('\n').replaceAll('./fonts/','/v590/fonts/')
const home = readFileSync('public/index.html','utf8')
  .replace(/<script[^>]+runtime-config[^>]*><\/script>/,'')
  .replace(/<script[^>]+start\.js[^>]*><\/script>/,'<script type="module" src="/src/main.tsx"></script>')
  .replace(/<link rel="manifest"[^>]*>/,'')
  .replace(/<link rel="stylesheet"[^>]*>/,'<style>'+fonts+'</style><link rel="stylesheet" href="/src/ui.css">')
  .replace('<body>', '<body><div style="text-align:center;background:#721537;color:white;padding:5px">LOCAL DEV · Offline preview</div>')
if(!home.includes('/src/main.tsx') || home.includes('runtime-config') || home.includes('start.js')) throw Error('Unexpected HTML entry')
export default defineConfig({
 publicDir:false,
 server:{host:'127.0.0.1',port:5173,strictPort:true,open:true},
 plugins:[react(),{
  name:'wmk-local',enforce:'pre',
  configureServer(s){
   s.middlewares.use(async(req,res,next)=>{
    try{
     const path=(req.url||'/').split('?')[0]
     if(path==='/'||path==='/index.html'){
      const html=await s.transformIndexHtml('/index.html',home)
      res.setHeader('Content-Type','text/html; charset=utf-8')
      res.setHeader('Content-Security-Policy',"frame-src 'none'; connect-src 'self' ws://127.0.0.1:5173; worker-src 'self' blob:")
      return res.end(html)
     }
     if(/^\/(assets\/|v590\/|wmk(192|512)\.png)/.test(path)) req.url='/dist'+req.url
     next()
    }catch(e){next(e)}
   })
  },
  transform(code,id){
   if(id.endsWith('/src/main.tsx'))return code.replace("if(!native&&'serviceWorker'in navigator)","if(false)")
   if(!id.endsWith('/src/api.ts'))return
   const mark='async function invoke(method:Method,args:unknown[]):Promise<unknown>{'
   if(!code.includes(mark))throw Error('Check API adapter')
   return code.replace(mark,mark+'\n return localRead(method,args)\n')+'\n'+localRead.toString()
  }
 }]
})
function localRead(method,args){
 const roles=['ธุรการ','ครู','รองผู้อำนวยการ','ผู้อำนวยการ']
 const profile=i=>({userId:'local-'+i,role:roles[i],name:'ตัวอย่าง '+roles[i],username:'local'})
 const dashboard=i=>({user:profile(i),allDocs:[],revision:'local',buckets450:{},rules49:{}})
 if(method==='getLoginPresentation')return {ready:true,media:[],WELCOME_TEXT:'โหมดพัฒนาในเครื่อง'}
 if(method==='getWmkProfileMenu410')return {listId:'local',profiles:roles.map((role,slot)=>({...profile(slot),slot,roleLabel:role}))}
 if(method==='chooseWmkProfile410')return {success:true,token:'local-'+args[1],user:profile(args[1]),dashboard:dashboard(args[1])}
 if(method==='getDashboardDocuments')return dashboard(Number(String(args[0]).split('-')[1]))
 if(method==='getNotificationCenter')return {notifications:[]}
 if(method==='getUserDocumentPrefs')return {favorites:[],recent:[]}
 if(method==='reportData49')return {pages:{},byDoc:{}}
 if(method==='wmkGetPaperStats')return {totalPages:0}
 if(method==='care590'&&args[1]?.op==='list')return {docs:[],backups:[],storage:{}}
 if(method==='logout')return true
 throw Error('โหมดพัฒนาในเครื่อง ไม่มีการเชื่อมต่อระบบจริง')
}