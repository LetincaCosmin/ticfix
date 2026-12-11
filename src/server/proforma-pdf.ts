import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {readFileSync} from 'node:fs';
import {money} from '../lib/billing';
export async function makeProformaPdf(invoice:{reference:string;periodKey:string|null;totalBani:number;subtotalBani:number;fiscalSnapshot:unknown;lines:{description:string;quantity:number;totalBani:number}[]}){
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(readFileSync('assets/fonts/Lato-Regular.ttf'),{subset:true});let page=pdf.addPage([595,842]),y=790;
 function line(text:string,size=11,red=false){const max=500;let remaining=text;while(remaining){let len=remaining.length;while(font.widthOfTextAtSize(remaining.slice(0,len),size)>max&&len>1)len--;const part=remaining.slice(0,len);if(y<60){page=pdf.addPage([595,842]);y=790;}page.drawText(part,{x:46,y,size,font,color:red?rgb(248/255,1/255,1/255):rgb(.1,.11,.14)});y-=size+9;remaining=remaining.slice(len);}}
 line('TicFix',26,true);line('Tic. Exact la Fix.',12);y-=12;line('PROFORMĂ — DOCUMENT INFORMATIV',17,true);line('Nu este factură fiscală. Nu atestă încasarea unei plăți.');line(invoice.reference);line(`Perioadă: ${invoice.periodKey??'—'}`);y-=10;const snapshot=invoice.fiscalSnapshot as Record<string,string>|null;for(const value of [snapshot?.legalName,snapshot?.cui?`CUI: ${snapshot.cui}`:'',snapshot?.address,snapshot?.locality,snapshot?.county])if(value)line(value);y-=10;
 for(const item of invoice.lines)line(`${item.description} · ${item.quantity} · ${money(item.totalBani)}`);
 y-=12;line(`Total informativ fără TVA: ${money(invoice.subtotalBani)}`,15,true);line('TVA și regimul fiscal se stabilesc înainte de emiterea unei facturi reale.');line('Document disponibil exclusiv în contul autorizat.');pdf.setTitle(`Proformă ${invoice.reference}`);pdf.setProducer('TicFix');return Buffer.from(await pdf.save());
}
