import { assertSameOrigin } from '@/server/request-security';
import { updateFavorite } from '@/server/favorites';
import { DomainError } from '@/server/errors';
export async function POST(request: Request) {
  
  try { assertSameOrigin(request); return Response.json(await updateFavorite(await request.json()), { headers: { 'Cache-Control': 'no-store' } }); }
  catch (error) { return Response.json({ error: error instanceof DomainError ? error.message : 'Cerere invalidă.' }, { status: error instanceof DomainError && error.code === 'FORBIDDEN' ? 403 : 400 }); }
}
