import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const asset=ext=>readdirSync('dist/assets').find(x=>x.endsWith(ext))
const read=ext=>readFileSync('dist/assets/'+asset(ext),'utf8')
const url='data:model/gltf-binary;base64,'+readFileSync('dist/assets/'+asset('.glb')).toString('base64')
const js=read('.js').replace(/new URL\(["'`][^"'`]*\.glb["'`],import.meta.url\).href/,()=>JSON.stringify(url))
if(!js.includes(url))throw Error('missing model')
const html=readFileSync('dist/index.html','utf8').replace(/<script [^>]*><\/script>/,()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>').replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+read('.css')+'</style>')
writeFileSync('../FanViewer.html',html)
