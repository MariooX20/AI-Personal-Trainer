import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
// Service-role client: server only. Always filter by the verified user id.
export const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth:{ persistSession:false } })
