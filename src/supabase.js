
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://qccfhqnlhptcasxinjrx.supabase.co'
const supabaseKey = 'sb_publishable_LdmBPJY-BFWB57A8bjypBg_aT_Qi5vz'

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
)
