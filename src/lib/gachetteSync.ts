import { supabase } from "./supabase";

export interface StackGachette {
  joueurId: string;
  pseudo: string;
  jetonsRestants: number;
  updatedAt?: string;
}

export const CAVE_MAX_GACHETTE = 5000;
export const CAPITAL_INITIAL_GACHETTE = 20000;

/**
 * Calcule la cave autorisée pour l'inscription à une soirée La Gachette.
 * - 0 jeton restant => 0 (inscription bloquée)
 * - Entre 1 et 4999 => le restant exact du stack
 * - 5000 et plus => 5000 maximum
 */
export function calculerCaveAutoriseeGachette(jetonsRestants: number): number {
  const propre = Math.max(0, Math.round(jetonsRestants));
  if (propre === 0) return 0;
  return Math.min(CAVE_MAX_GACHETTE, propre);
}

export async function chargerStacksGachetteDb(): Promise<StackGachette[]> {
  const { data, error } = await supabase
    .from("gachette_stacks")
    .select("joueur_id, pseudo, jetons_restants, updated_at")
    .order("jetons_restants", { ascending: false });

  if (error || !Array.isArray(data)) return [];
  return data.map((row) => ({
    joueurId: String(row.joueur_id),
    pseudo: String(row.pseudo || "Membre"),
    jetonsRestants: Math.max(0, Number(row.jetons_restants) || 0),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  }));
}

export async function enregistrerStackGachetteDb(
  joueurId: string,
  pseudo: string,
  jetonsRestants: number,
): Promise<{ ok: boolean; message?: string }> {
  const valeur = Math.max(0, Math.round(jetonsRestants));
  const { error } = await supabase.from("gachette_stacks").upsert(
    {
      joueur_id: joueurId,
      pseudo,
      jetons_restants: valeur,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "joueur_id" },
  );
  return error ? { ok: false, message: error.message } : { ok: true };
}
