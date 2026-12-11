type Completion={description:string;phone:string;publicEmail:string;logoUrl:string|null;imageUrl:string|null;locations:{address:string;services:unknown[]}[]};
export function businessCompletion(b:Completion){const checks=[Boolean(b.description.trim()),Boolean(b.phone||b.publicEmail),Boolean(b.logoUrl),Boolean(b.imageUrl),b.locations.some(l=>Boolean(l.address)),b.locations.some(l=>l.services.length>0)];return Math.round(checks.filter(Boolean).length/checks.length*100);}

export function businessStatusLabel(status:string){return ({DRAFT:'În configurare',PENDING:'În verificare',APPROVED:'Activă',SUSPENDED:'Suspendată',REJECTED:'Respinsă'} as Record<string,string>)[status]??status;}
