import { createClient } from '@supabase/supabase-js';

// The URL and anon key are PUBLIC by design. All protection comes from Row Level Security in supabase/schema.sql.
// NEVER put the service_role key or any Amadeus secret in a VITE_ variable.
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const dbEnabled = Boolean(url && key && !/YOUR-/.test(url + key));
export const supabase = dbEnabled ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
