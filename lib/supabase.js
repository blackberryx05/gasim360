
// ============================================================
// CONFIGURACIÓN DE SUPABASE
// REACT NATIVE
// ============================================================


// 1. IMPORTACIONES

import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { createClient } from '@supabase/supabase-js';


// ============================================================
// 2. CREDENCIALES DE SUPABASE
// ============================================================

// Reemplazar con los datos de tu proyecto en Supabase.

const SUPABASE_URL = 'https://owljdfmucrvupqvghuqz.supabase.co';

const SUPABASE_ANON_KEY = 'sb_publishable_nr51qlhXbPejAveBMhZ-zQ_coZItD-R';


// ============================================================
// 3. CREAR CLIENTE DE SUPABASE
// ============================================================

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
        auth: {
            storage: AsyncStorage,

            autoRefreshToken: true,

            persistSession: true,

            detectSessionInUrl: false,
        },
    }
);
