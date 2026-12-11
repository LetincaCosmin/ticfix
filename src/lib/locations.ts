export type Location = { id: string; name: string; county: string; countryCode: 'RO' };

// Initial real locality catalog, not an exhaustive SIRUTA import.
// These are application IDs, never presented as official SIRUTA codes.
export const locations: readonly Location[] = [
  ['alba-iulia-ab', 'Alba Iulia', 'Alba'], ['alexandria-tr', 'Alexandria', 'Teleorman'],
  ['arad-ar', 'Arad', 'Arad'], ['bacau-bc', 'Bacău', 'Bacău'],
  ['baia-mare-mm', 'Baia Mare', 'Maramureș'], ['bistrita-bn', 'Bistrița', 'Bistrița-Năsăud'],
  ['botosani-bt', 'Botoșani', 'Botoșani'], ['braila-br', 'Brăila', 'Brăila'],
  ['brasov-bv', 'Brașov', 'Brașov'], ['bucuresti-b', 'București', 'București'],
  ['buftea-if', 'Buftea', 'Ilfov'], ['buzau-bz', 'Buzău', 'Buzău'],
  ['calarasi-cl', 'Călărași', 'Călărași'], ['cluj-napoca-cj', 'Cluj-Napoca', 'Cluj'],
  ['constanta-ct', 'Constanța', 'Constanța'], ['craiova-dj', 'Craiova', 'Dolj'],
  ['deva-hd', 'Deva', 'Hunedoara'], ['drobeta-turnu-severin-mh', 'Drobeta-Turnu Severin', 'Mehedinți'],
  ['focsani-vn', 'Focșani', 'Vrancea'], ['galati-gl', 'Galați', 'Galați'],
  ['giurgiu-gr', 'Giurgiu', 'Giurgiu'], ['iasi-is', 'Iași', 'Iași'],
  ['miercurea-ciuc-hr', 'Miercurea Ciuc', 'Harghita'], ['oradea-bh', 'Oradea', 'Bihor'],
  ['piatra-neamt-nt', 'Piatra Neamț', 'Neamț'], ['pitesti-ag', 'Pitești', 'Argeș'],
  ['ploiesti-ph', 'Ploiești', 'Prahova'], ['ramnicu-valcea-vl', 'Râmnicu Vâlcea', 'Vâlcea'],
  ['resita-cs', 'Reșița', 'Caraș-Severin'], ['satu-mare-sm', 'Satu Mare', 'Satu Mare'],
  ['sfantu-gheorghe-cv', 'Sfântu Gheorghe', 'Covasna'], ['sibiu-sb', 'Sibiu', 'Sibiu'],
  ['slatina-ot', 'Slatina', 'Olt'], ['slobozia-il', 'Slobozia', 'Ialomița'],
  ['suceava-sv', 'Suceava', 'Suceava'], ['targoviste-db', 'Târgoviște', 'Dâmbovița'],
  ['targu-jiu-gj', 'Târgu Jiu', 'Gorj'], ['targu-mures-ms', 'Târgu Mureș', 'Mureș'],
  ['timisoara-tm', 'Timișoara', 'Timiș'], ['tulcea-tl', 'Tulcea', 'Tulcea'],
  ['vaslui-vs', 'Vaslui', 'Vaslui'], ['zalau-sj', 'Zalău', 'Sălaj'],
].map(([id, name, county]) => ({ id, name, county, countryCode: 'RO' }));

export const DEFAULT_LOCATION_ID = 'resita-cs';
export function findLocation(id: string | null | undefined) {
  return locations.find(location => location.id === id);
}
export function resolveLocationId(id: string | null | undefined): string {
  return findLocation(id)?.id ?? DEFAULT_LOCATION_ID;
}
