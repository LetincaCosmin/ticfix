export type Category = string;
export type Service = { id: string; name: string; description?:string; duration: number; price: number };
export type Business = {
  slug?:string;logo?:string;categories?:string[];
  newBookingsAvailable?:boolean;
  id: string;
  name: string;
  category: string;
  specialty: string;
  address: string;
  city: string;
  locationId: string;
  rating: string;
  reviews: number;
  image: string;
  badge?: string;
  branchId?: string;
  isTestData?: boolean;
  services: Service[];
};
export type CatalogSource = 'mock' | 'sqlite' | 'supabase';
export type CatalogCategory = { id: string; slug: string; name: string; icon?:string };
export type BusinessCatalog = { source: CatalogSource; rotationPeriod?:string; businesses: Business[]; categories?: CatalogCategory[]; localities?: import('./locations').Location[]; filters?: import('./catalog-query').PublicFilters; total?: number; pageSize?: number; hasRatings?: boolean; serviceOptions?: {id:string;name:string}[]; favoriteIds?: string[] };

// No confirmed booking or available slot is returned before a real backend exists.
export type AvailabilityResult = { status: 'unavailable'; reason: 'backend-not-connected'; slots: [] };
export function getAvailability(): AvailabilityResult {
  return { status: 'unavailable', reason: 'backend-not-connected', slots: [] };
}

