import { createClient as createSupabaseClient, type SupabaseClient, type User } from "@supabase/supabase-js";

/** The raw access token from an `Authorization: Bearer <token>` header, or null. */
export function getBearerToken(request: Request): string | null {
  return request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? null;
}

/**
 * The user behind an `Authorization: Bearer <access token>` header, or null when the
 * header is missing or the token is not valid. This is how the mobile app (`mobile/`)
 * authenticates to API routes — it holds a Supabase session but no web cookies.
 */
export async function getUserFromBearer(request: Request): Promise<User | null> {
  const token = getBearerToken(request);
  if (!token) return null;

  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
  const { data, error } = await supabase.auth.getUser(token);
  return error ? null : data.user;
}

/**
 * The caller behind a Bearer header, with a Supabase client that acts as them: every
 * query it makes carries their token, so RLS keeps it to their own rows exactly as the
 * web's cookie client does. Null when the header is missing or the token is not valid.
 */
export async function getBearerSession(
  request: Request
): Promise<{ user: User; supabase: SupabaseClient } | null> {
  const token = getBearerToken(request);
  const user = token ? await getUserFromBearer(request) : null;
  if (!token || !user) return null;

  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    }
  );
  return { user, supabase };
}
