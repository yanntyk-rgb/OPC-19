import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://ukantkeuvttlzupuvxmd.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_u_k8JqibPUqx-roKrPVfgQ_K23R-7X5";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "Variables VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY manquantes dans .env.local"
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type RoleCompte = "admin" | "bureau" | "membre";

export interface ProfilAuth {
  id: string;
  email: string | null;
  role: RoleCompte;
}
