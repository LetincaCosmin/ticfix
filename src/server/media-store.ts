export interface MediaStore {
 put(path:string,bytes:Buffer):Promise<void>;
 read(path:string):Promise<Buffer>;
 remove(path:string):Promise<void>;
}
