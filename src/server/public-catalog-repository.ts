import {requireRole} from './permissions';
import {configuredPublicLocation} from '../lib/publication';
import {photoOrder} from './gallery-service';
import {newBookingAccess} from './welcome-benefit';
import {ensureFinancialAccess} from './billing-ledger';
import {isPostgresClient} from './database-kind';
import type { PrismaClient } from '@prisma/client';
import { normalizeSearch, type PublicFilters } from '../lib/catalog-query';
import type { Business, BusinessCatalog } from '../lib/catalog';
import {BookingService} from './booking-service';
import {DomainError} from './errors';
import {rotateBusinesses,catalogRotationPeriod} from '../lib/catalog-rotation';

export class PublicCatalogRepository {
  private db: PrismaClient;
  private mode: string | undefined;
  constructor(db: PrismaClient, mode = process.env.NODE_ENV) { this.db = db; this.mode = mode; }
  private visibility() { return { status: 'APPROVED' as const, published: true,members:{some:{role:'OWNER' as const,user:{emailConfirmedAt:{not:null}}}}, administrativelyHidden:false,needsReclassification:false,category:{active:true,beautyAllowed:true}, ...((isPostgresClient(this.db)||this.mode==='production') ? { isTestData: false } : {}) }; }
  categories() { return this.db.category.findMany({ where: { active: true,beautyAllowed:true }, orderBy: [{sortOrder:'asc'},{name:'asc'}], select: { id: true, slug: true, name: true,icon:true } }); }
  async profileIndex(){
    const rows=await this.db.business.findMany({where:this.visibility(),select:{id:true,slug:true,updatedAt:true,locations:{where:{active:true},include:{locality:true,schedules:true,services:{where:{active:true,category:{active:true,beautyAllowed:true}},include:{category:true}}}}}});
    return rows.filter(b=>b.locations.some(configuredPublicLocation)).map(b=>({id:b.id,slug:b.slug,updatedAt:b.updatedAt}));
  }
  async serviceOptions(){const services=await this.db.service.findMany({where:{active:true,location:{active:true,business:this.visibility()}},select:{name:true},orderBy:{name:'asc'}});return Array.from(new Set(services.map(s=>s.name))).map(name=>({id:name,name}));}
  async localities() { return (await this.db.locality.findMany({ where: { country: 'RO' }, orderBy: { name: 'asc' } })).map(l=>({id:l.id,name:l.name,county:l.county,countryCode:'RO' as const})); }

  async search(filters: PublicFilters,options:{homepage?:boolean;now?:Date}={}): Promise<BusinessCatalog> {
    const rows = await this.db.business.findMany({ where: {...this.visibility(),locations:{some:{active:true,localityId:filters.city,services:{some:{active:true}}}}}, include: { photos:{orderBy:photoOrder}, categories:{include:{category:true}},category: true, reviews: { where: { published: true }, select: { rating: true } }, locations: { where: { active: true, localityId: filters.city }, include: { locality: true,schedules:true,services: { where: { active: true,category:{active:true,beautyAllowed:true} }, include: { category: true } } } } } });
    const cards: (Business & { rank: number; minimum: number; average: number })[] = [];
    for (const b of rows) for (const l of b.locations) {
      if(!configuredPublicLocation(l))continue;
      let services = l.services.filter(s => s.category.active&&s.category.beautyAllowed&&(!filters.category || s.category.active&&s.category.beautyAllowed&&s.category.slug === filters.category) && s.priceBani >= Math.round(filters.min * 100) && s.priceBani <= Math.round(filters.max * 100));
      if(filters.date){const engine=new BookingService(this.db),available=[];for(const service of services){try{if((await engine.slots({locationId:l.id,serviceId:service.id,date:filters.date})).slots.length)available.push(service);}catch(error){if(!(error instanceof DomainError)||!['INVALID_STATE','NOT_FOUND'].includes(error.code))throw error;}}services=available;}
      if (!services.length) continue;
      const text = normalizeSearch([b.name, b.description, b.category.name, l.name, l.locality.name, ...services.map(s => s.name)].join(' '));
      if (!text.includes(normalizeSearch(filters.q)) || !text.includes(normalizeSearch(filters.term))) continue;
      const average = b.reviews.length ? b.reviews.reduce((sum, r) => sum + r.rating, 0) / b.reviews.length : 0;
      if (filters.rating && (!b.reviews.length || average < filters.rating)) continue;
      cards.push({slug:b.slug,logo:safeImage(b.logoUrl),categories:[...new Set([b.category,...b.categories.map(c=>c.category)].filter(c=>c.active&&c.beautyAllowed).map(c=>c.name))],id: b.id, branchId: l.id, name: b.name, category: b.category.name, specialty: l.name, address: l.address, city: l.locality.name, locationId: l.localityId,
        rating: b.reviews.length ? average.toFixed(1).replace('.', ',') : '', reviews: b.reviews.length, image: safeImage(b.imageUrl ?? l.imageUrl), isTestData: b.isTestData,
        services: services.map(s => ({ id: s.id, name: s.name,description:s.description,duration: s.durationMinutes, price: s.priceBani / 100 })),
        minimum: Math.min(...services.map(s => s.priceBani)), average, rank: normalizeSearch(b.name).includes(normalizeSearch(filters.q)) ? 2 : 1 });
    }
    cards.sort((a, b) => filters.sort === 'price' ? a.minimum - b.minimum || a.name.localeCompare(b.name, 'ro') : filters.sort === 'rating' ? b.average - a.average || a.name.localeCompare(b.name, 'ro') : b.rank - a.rank || a.name.localeCompare(b.name, 'ro'));
    const pageSize = 12;
    const rotationPeriod=options.homepage&&filters.sort==='recommended'&&!filters.q?catalogRotationPeriod(options.now??new Date()):undefined;
    const ordered=rotationPeriod?rotateBusinesses(cards,rotationPeriod):cards;
    return { source:isPostgresClient(this.db)?'supabase':'sqlite', rotationPeriod, categories: await this.categories(), localities: await this.localities(), filters, total: cards.length, pageSize, hasRatings: rows.some(b => b.reviews.length > 0), businesses: ordered.slice((filters.page - 1) * pageSize, filters.page * pageSize).map(({ rank, minimum, average, ...card }) => { void rank; void minimum; void average; return card; }) };
  }

  getBusiness(id:string){return this.businessData(id);}
  async getOwnerPreview(actorId:string,id:string){await requireRole(this.db,actorId,'PROVIDER');return this.businessData(id,actorId);}
  private async businessData(id: string, previewOwnerId?:string) {
    const row = await this.db.business.findFirst({ where: { ...(previewOwnerId?{members:{some:{userId:previewOwnerId,role:'OWNER' as const}}}:this.visibility()), OR: [{ id }, { slug: id }] }, include: { photos:{orderBy:photoOrder}, categories:{include:{category:true}},category: true, reviews: { where: { published: true }, select: { id: true, rating: true, createdAt: true } }, locations: { where: { active: true }, include: { locality: true,services: { where: { active: true,category:{active:true,beautyAllowed:true} },include:{category:true},orderBy: { priceBani: 'asc' } }, schedules: { include: { breaks: true }, orderBy: { dayOfWeek: 'asc' } } } } } });
    if (!row) return null;
    if(!previewOwnerId){row.locations=row.locations.filter(configuredPublicLocation);if(!row.locations.length)return null;}
    const bookingStates=new Map<string,boolean>();for(const location of row.locations){if(previewOwnerId){bookingStates.set(location.id,false);continue;}let allowed=await newBookingAccess(this.db,row,location.fiscalProfileId);try{await ensureFinancialAccess(this.db,row.id);}catch{allowed=false;}bookingStates.set(location.id,allowed);}
    return { id: row.id, slug: row.slug, name: row.name,categories:row.categories.filter(c=>c.category.active&&c.category.beautyAllowed).map(c=>c.category.name),description: row.description, category: row.category.name, logo: safeImage(row.logoUrl),phone:row.phone,publicEmail:row.publicEmail,website:safeLink(row.website),facebook:safeLink(row.facebook),instagram:safeLink(row.instagram),tiktok:safeLink(row.tiktok),otherLink:safeLink(row.otherLink), image: safeImage(row.imageUrl), isTestData: row.isTestData,
      photos: row.photos.map(p=>({id:p.id,locationId:p.locationId,url:safeImage(p.url),alt:p.alt})), reviews: row.reviews.map(r => ({id:r.id,rating:r.rating,createdAt:r.createdAt.toISOString()})),
      locations: row.locations.map(l => ({ newBookingsAvailable:bookingStates.get(l.id)??false,id: l.id, name: l.name, address: l.address, city: l.locality.name, county:l.locality.county, localityId: l.localityId, image: safeImage(l.imageUrl), timeZone: l.timeZone,phone:l.phone,publicEmail:l.publicEmail,directionsUrl:safeLink(l.directionsUrl),latitude:l.latitude,longitude:l.longitude,
        services: l.services.map(s => ({ id: s.id, name: s.name,description:s.description,duration: s.durationMinutes, price: s.priceBani / 100,category:{id:s.category.id,name:s.category.name} })),
        schedules: l.schedules.map(s => ({ day: s.dayOfWeek, opens: s.opensMinute, closes: s.closesMinute, closed: s.closed, breaks: s.breaks.map(b => ({ starts: b.startsMinute, ends: b.endsMinute })) })) })) };
  }
  async getLocation(id: string) {
    const location = await this.db.businessLocation.findFirst({ where: { id, active: true, business: this.visibility() }, select: { businessId: true } });
    if (!location) return null;
    const business = await this.getBusiness(location.businessId);
    const branch = business?.locations.find(l => l.id === id);
    return business && branch ? { business, branch } : null;
  }
}

function safeImage(value: string | null) { return value?.startsWith('/') && !value.startsWith('//') && !/["'()\\]/.test(value) ? value : ''; }


function safeLink(value:string){try{const url=new URL(value);return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.href:"";}catch{return "";}}
