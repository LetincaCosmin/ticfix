import sharp from 'sharp';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
const sources=JSON.parse(await readFile('.test-data/category-assets-source.json','utf8'));
await mkdir('public/categories',{recursive:true});
const composites=[],report=[];
for(const [i,[id,path]] of Object.entries(sources).entries()){
 const meta=await sharp(path).metadata();if(!meta.hasAlpha)throw Error(id+': transparent alpha required');
 const target=`public/categories/${id}.webp`;
 await sharp(path).resize(320,320,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:88,effort:6}).toFile(target);
 const rgba=await sharp(target).ensureAlpha().raw().toBuffer();let clear=0;for(let j=3;j<rgba.length;j+=4)if(rgba[j]===0)clear++;
 if(clear<100)throw Error(id+': missing transparent background');
 const preview=await sharp(target).resize(230,210,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
 composites.push({input:preview,left:(i%4)*280+25,top:Math.floor(i/4)*270+20});
 const label=Buffer.from(`<svg width="280" height="30"><text x="140" y="22" text-anchor="middle" fill="white" font-family="Arial" font-size="15">${id}</text></svg>`);
 composites.push({input:label,left:(i%4)*280,top:Math.floor(i/4)*270+230});
 report.push({id,path:target,width:320,height:320,bytes:(await stat(target)).size,hasAlpha:true,transparentPixels:clear});
}
await sharp({create:{width:1120,height:810,channels:4,background:'#17181f'}}).composite(composites).png().toFile('.test-data/category-assets-preview.png');
await writeFile('.test-data/category-assets-report.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({count:report.length,totalBytes:report.reduce((s,x)=>s+x.bytes,0),assets:report.map(x=>({id:x.id,bytes:x.bytes}))}));
