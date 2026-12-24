import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseUrl.startsWith('https://') && supabasePublishableKey
);

export const supabase: SupabaseClient | null =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey)
    : null;

export async function saveContactMessageToSupabase(input: {
  email: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured' };
  }

  const cleanEmail = input.email.trim().slice(0, 254);
  const cleanMessage = input.message.trim().slice(0, 2000);
  const derivedName = (cleanEmail.split('@')[0] || 'Visitor').trim().slice(0, 120) || 'Visitor';

  const { error } = await supabase.from('contact_messages').insert({
    name: derivedName,
    email: cleanEmail,
    project_type: 'Karar Matab Contact',
    message: cleanMessage,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

