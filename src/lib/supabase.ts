import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ungrwkkmrhtixtejwfjp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7POoY54CKaYYRzcgAiz56A_3qaIEpBL';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);