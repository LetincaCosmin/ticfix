export type AccountLink={href:string;label:string};
export function accountLinks(role:string):AccountLink[]{
 if(role==='PROVIDER')return [{href:'/business',label:'Dashboard'},{href:'/business/afaceri',label:'Afacerile mele'},{href:'/business/calendar-programari',label:'Programări'},{href:'/business/setari',label:'Setări cont'}];
 if(role==='ADMIN')return [{href:'/admin',label:'Administrare'},{href:'/admin/setari',label:'Setări cont'}];
 return [{href:'/client',label:'Contul meu'},{href:'/client/programari',label:'Programările mele'},{href:'/client/favorite',label:'Favorite'},{href:'/client/setari',label:'Setări cont'}];
}
