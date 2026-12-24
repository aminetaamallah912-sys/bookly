import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://jgarviqraljkertwybzz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_qN1yJlphdfJSM1zaYH5KQQ_W3T64Wvv';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
