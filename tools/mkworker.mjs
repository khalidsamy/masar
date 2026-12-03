import fs from 'fs';
const html = fs.readFileSync('/downloads/masar-react/dist/index.html','utf8');
if(!html.includes('<div id="root">')) throw new Error('not the react build');
const src = 'const HTML = ' + JSON.stringify(html) + ';\n' +
'export default {\n  async fetch(req) {\n' +
'    return new Response(HTML, {headers: {"content-type": "text/html;charset=utf-8", "cache-control": "no-cache", "x-content-type-options": "nosniff"}});\n' +
'  }\n};\n';
fs.writeFileSync('/downloads/masar-react/build/site_worker_react.js', src);
const inj = 'const code=' + JSON.stringify(src) + ';\n' +
`const ta=document.querySelector('.native-edit-context');if(!ta) throw new Error('no editor');
ta.focus();
const o={key:'a',code:'KeyA',keyCode:65,ctrlKey:true,bubbles:true,cancelable:true};
ta.dispatchEvent(new KeyboardEvent('keydown',o));ta.dispatchEvent(new KeyboardEvent('keyup',o));
const dt=new DataTransfer();dt.setData('text/plain',code);
ta.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));
return code.length;
`;
fs.writeFileSync('/downloads/masar-react/build/inj_react.js', inj);
fs.writeFileSync('/downloads/masar-react/build/index.html', html);
console.log('html', html.length, 'worker', src.length, 'inj', inj.length);
