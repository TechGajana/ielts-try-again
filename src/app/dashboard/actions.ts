'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function logoutStudent() {
  (await cookies()).delete('session');
  redirect('/login');
}
