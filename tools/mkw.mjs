import fs from 'fs';
const src = fs.readFileSync('/downloads/masar-react/build/site_worker_react.js','utf8');
const n = 3, size = Math.ceil(src.length/n);
for (let i=0;i<n;i++){
  const part = src.slice(i*size,(i+1)*size);
  fs.writeFileSync(`/downloads/masar-react/build/w${i+1}.js`, `localStorage.setItem('w${i+1}',${JSON.stringify(part)});localStorage.getItem('w${i+1}').length`);
}
fs.writeFileSync('/downloads/masar-react/build/paste2.js',
`var code=(localStorage.getItem('w1')||'')+(localStorage.getItem('w2')||'')+(localStorage.getItem('w3')||'');
if(code.length<300000) throw new Error('code short '+code.length);
var ta=document.querySelector('.native-edit-context');
if(!ta) throw new Error('no editor');
ta.focus();
var o={key:'a',code:'KeyA',keyCode:65,ctrlKey:true,bubbles:true,cancelable:true};
ta.dispatchEvent(new KeyboardEvent('keydown',o));ta.dispatchEvent(new KeyboardEvent('keyup',o));
var dt=new DataTransfer();dt.setData('text/plain',code);
ta.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));
return code.length;`);
console.log('w files', size);
