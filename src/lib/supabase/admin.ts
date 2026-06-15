import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Service-role Supabase client. Bypasses RLS — use ONLY in trusted server
 * contexts (Twilio/Stripe webhooks, background jobs) where there is no signed-in
 * user but we still need to read/write on an owner's behalf. Never import into
 * client code.
 */
export function createAdminClient() {
  return createClient(env.supabase.url(), env.supabase.serviceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
