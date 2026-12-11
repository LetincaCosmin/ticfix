export function bookingReturnPath(value:unknown) {
  if(typeof value!=='string' || value.length>2000 || !value.startsWith('/rezervare?')) return null;
  try {
    const url=new URL(value,'http://local.invalid');
    if(url.origin!=='http://local.invalid' || url.pathname!=='/rezervare')return null;
    const params=new URLSearchParams();
    for(const key of ['locationId','serviceId','date','startsAt']) {const v=url.searchParams.get(key);if(v)params.set(key,v);}
    return `/rezervare?${params}`;
  } catch{return null;}
}
