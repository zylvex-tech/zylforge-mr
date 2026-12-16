const { chromium }=require('C:/Projects/zylforge-mr/apps/desktop/node_modules/playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const dir=__dirname;
const specs=[['zylvex','C:/Projects/zylvex-website/out',4381,['/','/contact/','/pricing/','/early-access/','/products/zylforge/','/products/zylforge/ide/','/docs/','/ai/']],['mr-web','C:/Projects/zylforge-mr/apps/web/dist',4382,null],['web-build','C:/Projects/zylforge-web-build/apps/web/dist',4383,null]];
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.json':'application/json'};
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});const result={browser:browser.version(),sites:{}};
 for(const [name,root,port,sample] of specs){
  const server=http.createServer((req,res)=>{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end('Not found')}res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});await new Promise(r=>server.listen(port,'127.0.0.1',r));
  const context=await browser.newContext();await context.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'||['data:','blob:'].includes(u.protocol)?route.continue():route.abort()});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));const rows=[];
  const routes=sample||JSON.parse(fs.readFileSync(path.join(dir,name+'-pages.json'))).map(x=>x.route);
  for(const route of routes){
   try {const response=await page.goto(`http://127.0.0.1:${port}${route}`,{waitUntil:'load',timeout:20000});await page.waitForTimeout(100);const observations=[];
    for(const width of [390,1440]){await page.setViewportSize({width,height:900});observations.push(await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,h1:[...document.querySelectorAll('h1')].map(x=>x.textContent),unlabelledButtons:[...document.querySelectorAll('button')].filter(x=>!x.textContent.trim()&&!x.getAttribute('aria-label')&&!x.getAttribute('title')).length,brokenImages:[...document.images].filter(x=>x.complete&&x.naturalWidth===0).map(x=>x.getAttribute('src'))})));if(route==='/')await page.screenshot({path:path.join(dir,`${name}-${width}.png`),fullPage:true});}
    rows.push({route,status:response.status(),observations});
   }catch(e){rows.push({route,error:e.message})}
  }
  if(name==='zylvex'){
   await page.goto(`http://127.0.0.1:${port}/contact/`);result.contactConfigurationMissing=(await page.content()).includes('YOUR_FORM_ID_HERE');
   result.staticApiStatus=(await context.request.get(`http://127.0.0.1:${port}/api/leads`)).status();
  }
  result.sites[name]={rows,errors};await context.close();await new Promise(r=>server.close(r));
 }
 await browser.close();fs.writeFileSync(path.join(dir,'browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(Object.fromEntries(Object.entries(result.sites).map(([k,v])=>[k,{routes:v.rows.length,errors:v.errors,overflow:v.rows.filter(r=>r.observations?.some(o=>o.overflow)).map(r=>r.route)}])),null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
