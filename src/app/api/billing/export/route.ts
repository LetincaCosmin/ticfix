import {currentUser} from '@/server/session';
import {exportFinancialCsv} from '@/server/finance-export';
export async function GET(request:Request){try{const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401});return new Response(await exportFinancialCsv(user.id,Object.fromEntries(new URL(request.url).searchParams)),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="ticfix-facturare.csv"','Cache-Control':'private, no-store'}});}catch{return new Response('Acces interzis',{status:403});}}
