import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {requireSessionRole} from '@/server/session';
import {publicCatalog} from '@/server/public-catalog';
import {PublicBusiness} from '@/components/public-business';
import {PublicGallery} from '@/components/public-gallery';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Previzualizare privată — TicFix',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const user=await requireSessionRole('PROVIDER'),b=await publicCatalog.getOwnerPreview(user.id,(await params).id);if(!b)notFound();
 return <><p className="container provider-preview-notice" role="status">Previzualizare privată. Doar proprietarul autorizat poate accesa această pagină. Programările sunt dezactivate.</p>{b.locations.length?<PublicBusiness business={b} preview/>:<main className="container"><h1>{b.name}</h1><PublicGallery privatePreview photos={b.photos} mainImage={b.image} name={b.name}/><p>Adaugă o locație pentru a completa profilul afacerii.</p></main>}</>;
}
