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
 * Stacks issus de poker_La_Gachette_2026-2027_CORRIGE_OPC.xlsx
 * (onglet "La Gachette - OPC" : 20 000 + cumul(Tapis final - Cave), borné à 0).
 */
export const STACKS_EXCEL_GACHETTE: { pseudo: string; jetons: number }[] = [
  { pseudo: "Narco", jetons: 54400 },
  { pseudo: "Vincent", jetons: 30300 },
  { pseudo: "Belette", jetons: 20000 },
  { pseudo: "Carole", jetons: 20000 },
  { pseudo: "Charly", jetons: 20000 },
  { pseudo: "Daffy", jetons: 20000 },
  { pseudo: "Imulus", jetons: 20000 },
  { pseudo: "Kiki", jetons: 20000 },
  { pseudo: "Kiwii", jetons: 20000 },
  { pseudo: "Louito", jetons: 20000 },
  { pseudo: "Macfly", jetons: 20000 },
  { pseudo: "Marius", jetons: 20000 },
  { pseudo: "Papillon", jetons: 20000 },
  { pseudo: "Shooter", jetons: 20000 },
  { pseudo: "Sistou", jetons: 20000 },
  { pseudo: "Yaka", jetons: 20000 },
  { pseudo: "Youss", jetons: 20000 },
  { pseudo: "Yaja_Riggs", jetons: 19800 },
  { pseudo: "Brendon", jetons: 15000 },
  { pseudo: "Kal", jetons: 15000 },
  { pseudo: "Lolette", jetons: 15000 },
  { pseudo: "Mteenono", jetons: 15000 },
  { pseudo: "Yohan", jetons: 15000 },
  { pseudo: "Chris C", jetons: 5000 },
  { pseudo: "Clement", jetons: 5000 },
];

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

  if (!error && Array.isArray(data) && data.length > 0) {
    return data.map((row) => ({
      joueurId: String(row.joueur_id),
      pseudo: String(row.pseudo || "Membre"),
      jetonsRestants: Math.max(0, Number(row.jetons_restants) || 0),
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    }));
  }

  return STACKS_EXCEL_GACHETTE.map((item, index) => ({
    joueurId: `excel-${index + 1}`,
    pseudo: item.pseudo,
    jetonsRestants: item.jetons,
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
