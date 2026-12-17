import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const PRIVATE_REPORTS_BUCKET = 'private-wellness-reports';

export interface SupabaseAuthIdentity {
  supabaseAuthId: string;
}

export type TokenVerifier = (accessToken: string) => Promise<SupabaseAuthIdentity | null>;

export function createSupabaseServerClient(
  envSource: NodeJS.ProcessEnv = process.env
): SupabaseClient | null {
  const url = envSource.SUPABASE_URL?.trim();
  const serviceRoleKey = envSource.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function createSupabaseTokenVerifier(
  envSource: NodeJS.ProcessEnv = process.env
): TokenVerifier {
  const client = createSupabaseServerClient(envSource);

  return async (accessToken: string) => {
    if (!client || !accessToken.trim()) {
      return null;
    }

    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user?.id) {
      return null;
    }

    return { supabaseAuthId: data.user.id };
  };
}

export async function createPrivateReportSignedUrl(
  client: SupabaseClient,
  storageObjectPath: string,
  expiresInSeconds = 120
): Promise<string> {
  const { data, error } = await client.storage
    .from(PRIVATE_REPORTS_BUCKET)
    .createSignedUrl(storageObjectPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error('Unable to generate signed URL for private wellness report.');
  }

  return data.signedUrl;
}
