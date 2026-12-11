import 'server-only';
import {revalidatePath} from 'next/cache';
export function invalidatePublicCatalog(){
 revalidatePath('/');revalidatePath('/cautare');revalidatePath('/categorii');
 revalidatePath('/categorii/[slug]','page');revalidatePath('/afaceri/[id]','page');revalidatePath('/locatii/[id]','page');
}
