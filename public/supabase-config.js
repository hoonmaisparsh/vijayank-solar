import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm';

export const SUPABASE_URL = 'https://zxghkheibfwhykodxuwp.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zOs9ZepLP_EIIG4MM6O4Tg_FI3hOLa9';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
