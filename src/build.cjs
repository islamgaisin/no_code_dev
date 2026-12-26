const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',read('layout.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*CODE*/',()=>read('model.js')+'\n'+read('ui.js')));
fs.writeFileSync('dist/qa.html',read('qa.html').replace('/*APP*/',()=>JSON.stringify(read('dist/index.html')).replaceAll('<','\\u003c')));
