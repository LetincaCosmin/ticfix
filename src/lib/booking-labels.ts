export const bookingStatusLabels:Record<string,string>={CONFIRMED:'Confirmată',COMPLETED:'Finalizată',CANCELLED_BY_CLIENT:'Anulată de client',CANCELLED_BY_PROVIDER:'Anulată de furnizor',CANCELLED_BY_ADMIN:'Anulată de administrator',NO_SHOW:'Client neprezentat'};
export const bookingStatusLabel=(value:string)=>bookingStatusLabels[value]??'Status actualizat';
export const bookingActionLabel=(value:string)=>({CREATED:'Creată',RESCHEDULED:'Reprogramată',CANCELLED:'Anulată',COMPLETED:'Finalizată',NO_SHOW:'Neprezentare'}[value]??'Actualizare');
