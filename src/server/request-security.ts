import {DomainError} from './errors';
export function requestOrigin(request:Request){
 const url=new URL(request.url),host=request.headers.get('host');
 if(host&&/^[a-z0-9.:[\]-]+$/i.test(host))url.host=host;
 return url.origin;
}
export function assertSameOrigin(request:Request){
 const origin=request.headers.get('origin'),url=new URL(request.url),host=request.headers.get('host');
 const expected=host?new URL(`${url.protocol}//${host}`).origin:url.origin;
 if(!origin||origin!==expected||request.headers.get('sec-fetch-site')==='cross-site')throw new DomainError('FORBIDDEN','Origine nepermisă.');
}
