const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('C:/Projects/zylforge-mr/apps/desktop/node_modules/typescript');
function load(f,cache={}){f=path.resolve(f);if(cache[f])return cache[f];const module={exports:{}};cache[f]=module.exports;const code=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;vm.runInNewContext(code,{exports:module.exports,module,require:p=>load(path.resolve(path.dirname(f),p+'.ts'),cache)});return module.exports}
for(const [name,root] of [['mr-web','C:/Projects/zylforge-mr/apps/web'],['web-build','C:/Projects/zylforge-web-build/apps/web']])fs.writeFileSync(path.join(__dirname,name+'-source-pages.json'),JSON.stringify(load(root+'/src/content/pages.ts').pages,null,2));
for(const [name,root] of [['mr','C:/Projects/zylforge-mr'],['web-build','C:/Projects/zylforge-web-build']]){
const f=root+'/apps/desktop/src/App.tsx';const source=fs.readFileSync(f,'utf8');const ast=ts.createSourceFile(f,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const rows=[];
function attrs(n){const a={};for(const p of n.attributes.properties||[]){if(p.name)a[p.name.text]=p.initializer?(ts.isStringLiteral(p.initializer)?p.initializer.text:p.initializer.getText(ast)):'true'}return a}
function visit(n,parent=''){
 let next=parent;
 if(ts.isJsxElement(n)&&n.openingElement.tagName.getText(ast)==='Route'){const a=attrs(n.openingElement);next=a.path?(a.path.startsWith('/')?a.path:parent+'/'+a.path):parent;if(a.path||a.index)rows.push({route:next,component:a.element,line:ast.getLineAndCharacterOfPosition(n.getStart(ast)).line+1});}
 if(ts.isJsxSelfClosingElement(n)&&n.tagName.getText(ast)==='Route'){const a=attrs(n);if(a.path&&!a.path.startsWith('{')||a.index)rows.push({route:a.path?(a.path.startsWith('/')?a.path:parent+'/'+a.path):parent,component:a.element,line:ast.getLineAndCharacterOfPosition(n.getStart(ast)).line+1});}
 ts.forEachChild(n,c=>visit(c,next));
}visit(ast);
const ed=load(root+'/apps/desktop/src/screens/education/educationScreens.ts').EDUCATION_SCREENS;
fs.writeFileSync(path.join(__dirname,name+'-desktop-routes.json'),JSON.stringify({explicit:rows,educationRegistry:ed},null,2));
}
console.log('Source registries captured');
