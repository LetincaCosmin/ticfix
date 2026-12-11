type Category={id:string;active:boolean;beautyAllowed:boolean};
type Service={active:boolean;durationMinutes:number;priceBani:number;category:Category};
export type PublicationLocation={active:boolean;name:string;address:string;locality:{country:string};services:Service[];schedules:{closed:boolean;opensMinute:number;closesMinute:number}[]};
export function configuredPublicLocation(location:PublicationLocation){return location.active&&location.name.trim().length>=2&&location.address.trim().length>=3&&location.locality.country==='RO'&&location.services.some(s=>s.active&&Number.isInteger(s.priceBani)&&s.priceBani>=0&&Number.isInteger(s.durationMinutes)&&s.durationMinutes>=5&&s.category.active&&s.category.beautyAllowed)&&location.schedules.some(s=>!s.closed&&s.opensMinute>=0&&s.closesMinute<=1440&&s.opensMinute<s.closesMinute);}
export function publicationRequirements(b:{name:string;slug:string;status:string;administrativelyHidden:boolean;category:Category;categories:{category:Category}[];locations:PublicationLocation[];members:{user:{emailConfirmedAt:Date|null}}[]}){
 const selected=[b.category,...b.categories.map(c=>c.category)],category=selected.find(c=>c.active&&c.beautyAllowed),missing:string[]=[];
 // Description, logo, fiscal details and admin approval are not publication prerequisites.
 if(b.name.trim().length<2||!b.slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug))missing.push('Profil comercial');
 if(!category)missing.push('Categorie activă');
 if(!b.members.some(m=>m.user.emailConfirmedAt))missing.push('Email confirmat');
 if(!b.locations.some(configuredPublicLocation))missing.push('Locație cu adresă, serviciu activ și program de lucru');
 const blocked=b.status==='SUSPENDED'||b.status==='REJECTED'||b.administrativelyHidden;
 return {ready:missing.length===0&&!blocked,blocked,missing,categoryId:category?.id};
}
