const postgresClients=new WeakSet<object>();
export function markPostgres(client:object){postgresClients.add(client);}
export function isPostgresClient(client:object){return postgresClients.has(client);}
