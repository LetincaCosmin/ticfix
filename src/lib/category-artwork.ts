/** Presentation-only mapping; the central category names, IDs and filters are unchanged. */
export const categoryArtwork:Record<string,string>={
 'coafor-hairstyling':'hair','frizerie-barber-shop':'barber','manichiura-pedichiura':'nails','cosmetica':'skincare',
 'laminare-stilizare-sprancene':'brows','extensii-gene':'lashes','epilare-definitiva':'laser','masaj-spa':'spa',
 'micropigmentare':'pigmentation','machiaj-profesional':'makeup','tatuaje-piercing':'tattoo','alte-servicii':'other',
};
export function categoryArtworkPath(slug:string){const name=categoryArtwork[slug];return name?`/categories/${name}.webp`:undefined;}
