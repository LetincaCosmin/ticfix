export function safeReturnTo(value:unknown,fallback='/cont') {
 if(typeof value!=='string'||value.length>2000||!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u0020]/.test(value))return fallback;
 try{const u=new URL(value,'https://ticfix.invalid');return u.origin==='https://ticfix.invalid'&&!/^\/(?:auth|api|login|register|forgot-password|reset-password)(?:\/|\?|$)/.test(value)?u.pathname+u.search+u.hash:fallback;}catch{return fallback;}
}
