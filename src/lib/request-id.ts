/** getRandomValues works on HTTP LAN too; randomUUID requires a secure context. */
export function createRequestId(cryptoProvider:Pick<Crypto,'getRandomValues'> = globalThis.crypto):string {
  if(!cryptoProvider?.getRandomValues)throw new Error('Browserul nu poate crea identificatorul rezervării. Actualizează browserul sau folosește HTTPS.');
  const bytes=cryptoProvider.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
