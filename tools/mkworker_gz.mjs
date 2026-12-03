import fs from 'fs';
import zlib from 'zlib';
const html = fs.readFileSync('/downloads/masar-react/dist/index.html','utf8');
if(!html.includes('<div id="root">')) throw new Error('not the react build');
const b64 = zlib.gzipSync(Buffer.from(html,'utf8'),{level:9}).toString('base64');
const src = 'const B64=' + JSON.stringify(b64) + ';\n' +
'let _c=null;\n' +
'async function page(){\n' +
'  if(_c!==null) return _c;\n' +
'  const bin=Uint8Array.from(atob(B64),c=>c.charCodeAt(0));\n' +
'  const ds=new DecompressionStream("gzip");\n' +
'  _c=await new Response(new Blob([bin]).stream().pipeThrough(ds)).text();\n' +
'  return _c;\n' +
'}\n' +
'export default {\n' +
'  async fetch(){\n' +
'    const body=await page();\n' +
'    return new Response(body,{headers:{"content-type":"text/html;charset=utf-8","cache-control":"no-cache","x-content-type-options":"nosniff"}});\n' +
'  }\n' +
'};\n';
fs.writeFileSync('/downloads/masar-react/build/site_worker_gz.js', src);
fs.writeFileSync('/downloads/masar-react/build/gz_b64.txt', b64);
console.log('html', html.length, 'b64', b64.length, 'worker', src.length);
