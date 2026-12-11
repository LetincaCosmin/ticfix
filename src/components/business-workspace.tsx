import {ProfileShare} from './profile-share';
import {publicProfilePath} from '@/lib/public-business';
import {providerRepository} from '@/server/provider-runtime';
import {workspaceData} from '@/server/management-runtime';
import {providerCalendarData} from '@/server/calendar-runtime';
import {WorkspaceManager} from './workspace-manager';
import {ScheduleEditor} from './schedule-editor';
import {BusinessProfileForm} from './business-profile-form';
import {ProviderUpload} from './provider-upload';
import {BusinessGallery} from './business-gallery';
export async function BusinessWorkspace({actorId,section,tab}:{actorId:string;section:string;tab?:string}){
 const identity=await providerRepository.identity(actorId);
 const data=await workspaceData(actorId,'PROVIDER'),locations=await providerCalendarData(actorId),focus=tab??section;
 if(!data.businesses.length)return <section><h1>Afacerea mea</h1><div className="business-configuration"><div><details className="configuration-panel" open><summary>Profilul afacerii</summary><p className="form-hint">Completează profilul, apoi adaugă locația, serviciile și programul de lucru.</p><BusinessProfileForm options={data.categories}/></details></div><aside className="configuration-media"><p>Logo-ul și galeria vor fi disponibile după crearea afacerii.</p></aside></div></section>;
 return <section><h1>Afacerea mea</h1>{data.businesses.map(b=>{const own={...data,businesses:[b]};return <div key={b.id} className="business-configuration"><div className="configuration-public-links"><ProfileShare provider path={publicProfilePath(b)} viewPath={identity?.profilePath} name={b.name}/></div><div className="configuration-fields"><details id="profil" className="configuration-panel" open={['afaceri','profil'].includes(focus)}><summary>Profilul afacerii</summary><BusinessProfileForm key={b.id} business={b} options={data.categories}/></details><details id="locatii" className="configuration-panel" open={focus==='locatii'}><summary>Locații</summary><WorkspaceManager data={own} role="PROVIDER" section="locatii"/></details><details id="servicii" className="configuration-panel" open={focus==='servicii'}><summary>Servicii și prețuri</summary><WorkspaceManager data={own} role="PROVIDER" section="servicii"/></details><details id="program" className="configuration-panel" open={['program','blocari'].includes(focus)}><summary>Program de lucru</summary><ScheduleEditor locations={locations.filter(l=>l.businessId===b.id)}/></details></div><aside className="configuration-media"><section className="configuration-panel"><ProviderUpload scope="LOGO" businessId={b.id} url={b.logoUrl} label="Logo-ul afacerii"/></section><div className="configuration-panel"><BusinessGallery businessId={b.id} photos={b.photos} mainImage={b.imageUrl}/></div></aside></div>;})}</section>;
}
