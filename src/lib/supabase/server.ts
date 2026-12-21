import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicKey, isSupabaseConfigured } from "../env";

export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    getSupabasePublicKey()!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component without mutable cookies; middleware handles refresh.
          }
        },
      },
    }
  );
}

export async function getAuthenticatedAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false as const, user: null };
  const { data } = await supabase.auth.getUser();
  return { configured: true as const, user: data.user };
}
