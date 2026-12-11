import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import sharp from 'sharp';
import {categoryArtwork,categoryArtworkPath} from '../src/lib/category-artwork.ts';
const luminance=hex=>{const value=hex.slice(1);const channels=[0,2,4].map(i=>parseInt(value.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;};
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
test('both token palettes keep readable body, secondary and semantic text',async()=>{
 const css=await readFile('src/app/design-tokens.css','utf8');
 for(const [name,block] of [['light',css.split('html[data-theme=dark]')[0]],['dark',css.split('html[data-theme=dark]')[1]]]){
  const tokens=Object.fromEntries([...block.matchAll(/--(tf-[\w-]+):\s*(#[a-f0-9]{6}|#fff)\b/g)].map(([,k,v])=>[k,v==='#fff'?'#ffffff':v]));
  for(const [fg,bg,min] of [['tf-text','tf-background',7],['tf-muted','tf-surface',4.5],['tf-link','tf-surface',4.5],['tf-success','tf-success-soft',4.5],['tf-warning','tf-warning-soft',4.5],['tf-danger','tf-danger-soft',4.5],['tf-control-border','tf-surface',3]])assert.ok(contrast(tokens[fg],tokens[bg])>=min,`${name} ${fg}/${bg}`);
 }
 assert.ok(contrast('#ffffff','#ed0033')>=4.5);
});
test('all twelve category objects exist, retain real alpha and remain lightweight',async()=>{
 assert.equal(Object.keys(categoryArtwork).length,12);assert.equal(new Set(Object.values(categoryArtwork)).size,12);
 let total=0;for(const slug of Object.keys(categoryArtwork)){
  const file='public'+categoryArtworkPath(slug),meta=await sharp(file).metadata();
  assert.equal(meta.format,'webp');assert.equal(meta.width,320);assert.equal(meta.height,320);assert.equal(meta.hasAlpha,true);
  const alpha=await sharp(file).extractChannel('alpha').stats();assert.equal(alpha.channels[0].min,0);assert.equal(alpha.channels[0].max,255);
  const size=(await stat(file)).size;assert.ok(size<50000);total+=size;
 }assert.ok(total<300000);assert.equal(categoryArtworkPath('unknown-category'),undefined);
});
