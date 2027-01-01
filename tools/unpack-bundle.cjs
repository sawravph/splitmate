const fs=require('fs'),zlib=require('zlib'),path=require('path');
const [src,out]=process.argv.slice(2);const h=fs.readFileSync(src,'utf8');
const get=t=>{const m=h.match(new RegExp('<script type="__bundler/'+t+'">([\\s\\S]*?)</script>'));return m&&JSON.parse(m[1])};
const man=get('manifest');const tpl=get('template');
fs.writeFileSync(path.join(out,'template.html'),typeof tpl==='string'?tpl:JSON.stringify(tpl,null,1));
fs.writeFileSync(path.join(out,'ext.json'),JSON.stringify(get('ext_resources'),null,1));
fs.writeFileSync(path.join(out,'order.json'),JSON.stringify(get('page_order'),null,1));
for(const [id,e] of Object.entries(man)){let b=Buffer.from(e.data||'','base64');if(e.compressed)b=zlib.gunzipSync(b);
const ext=(e.mime||'').split('/')[1]?.split(/[+;]/)[0]||'bin';if(!/^[\w-]+$/.test(id))continue;fs.writeFileSync(path.join(out,id+'.'+ext),b);console.log(id,e.mime,b.length)}
