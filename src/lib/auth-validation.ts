export type AuthMode='login'|'register'|'forgot-password';
export function authValidation(mode:AuthMode,form:FormData):string{
 const email=String(form.get('email')??'').trim(),password=String(form.get('password')??'');
 if(email.length>254||password.length>1024)return 'Date prea lungi.';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return 'Introdu o adresă de email validă.';
 if(mode!=='forgot-password'&&password.length<8)return 'Parola trebuie să aibă minimum 8 caractere.';
 if(mode==='register'){
  if(['firstName','lastName'].some(k=>String(form.get(k)??'').trim().length>100))return 'Numele este prea lung.';
  if(String(form.get('firstName')??'').trim().length<2||String(form.get('lastName')??'').trim().length<2)return 'Completează numele și prenumele.';
  if(!/^[+\d\s()-]{7,20}$/.test(String(form.get('phone')??'')))return 'Introdu un număr de telefon valid.';
  if(password!==form.get('confirmPassword'))return 'Parolele nu coincid.';
  if(!['client','provider'].includes(String(form.get('usage'))))return 'Alege utilizarea: client sau furnizor.';
  if(form.get('terms')!=='on')return 'Acceptarea termenilor este necesară.';
 }
 return '';
}
