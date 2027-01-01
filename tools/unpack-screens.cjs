const fs=require('fs'),path=require('path'),zlib=require('zlib'),cr=require('crypto');const [d,out,as]=process.argv.slice(2);
const t=fs.readFileSync(path.join(d,'template.html'),'utf8');let n=0;const assets={};const links={};
const names=[];
for(const m of t.matchAll(/<h2>(.*?)<\/h2><iframe src="about:blank#([\w-]+)"/g)){n++;
 const h=fs.readFileSync(path.join(d,m[2]+'.html'),'utf8');
 const get=k=>{const x=h.match(new RegExp('<script type="__bundler/'+k+'"[^>]*>([\\s\\S]*?)</script>'));return x&&JSON.parse(x[1])};
 const man=get('manifest')||{};let tpl=get('template')||'';const ext=get('ext_resources');
 for(const [id,e] of Object.entries(man)){let b=Buffer.from(e.data,'base64');if(e.compressed)b=zlib.gunzipSync(b);const sh=cr.createHash('sha1').update(b).digest('hex').slice(0,10);
  const x=(e.mime||'').split('/')[1]?.split(/[+;]/)[0].replace(/\W/g,'')||'bin';const nm=sh+'.'+x;if(!assets[nm]){assets[nm]={mime:e.mime,size:b.length,used:0};fs.writeFileSync(path.join(as,nm),b)}assets[nm].used++;tpl=tpl.split(id).join('ASSET/'+nm)}
 const slug=String(n).padStart(3,'0')+'-'+m[1].replace(/[^\w]+/g,'-').toLowerCase().replace(/^-|-$/g,'');fs.writeFileSync(path.join(out,slug+'.html'),tpl);names.push(slug);
 links[slug]=[...new Set([...tpl.matchAll(/href="([^"]+)"/g)].map(x=>x[1]))]}
fs.writeFileSync(path.join(out,'_links.json'),JSON.stringify(links,null,0).replace(/\],/g,'],\n'));
for(const [k,v] of Object.entries(assets))console.log(k,v.mime,v.size,'x'+v.used);
