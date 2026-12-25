import { supabase } from "./supabase";
import type { JoueurJeudiLive } from "./jeudiLive";

export interface LigneJoueurDb {
  id: string;
  date_jeudi: string;
  user_id: string;
  pseudo: string;
  statut: "actif" | "elimine";
  ordre_elimination: number | null;
}

export async function assurerSessionJeudi(dateJeudi: string): Promise<void> {
  await supabase
    .from("jeudi_live_sessions")
    .upsert({ date_jeudi: dateJeudi, statut: "ouvert" }, { onConflict: "date_jeudi" });
}

export async function chargerJoueursJeudiDb(dateJeudi: string): Promise<JoueurJeudiLive[]> {
  const { data, error } = await supabase
    .from("jeudi_live_joueurs")
    .select("id, date_jeudi, user_id, pseudo, statut, ordre_elimination")
    .eq("date_jeudi", dateJeudi)
    .order("created_at", { ascending: true });

  if (error || !data) return [];

  return (data as LigneJoueurDb[]).map((row) => ({
    id: row.user_id,
    pseudo: row.pseudo,
    statut: row.statut,
    ordreElimination: row.ordre_elimination ?? undefined,
  }));
}

export async function inscrireJoueurJeudiDb(
  dateJeudi: string,
  userId: string,
  pseudo: string,
): Promise<{ ok: boolean; message?: string }> {
  await assurerSessionJeudi(dateJeudi);
  const { error } = await supabase.from("jeudi_live_joueurs").upsert(
    {
      date_jeudi: dateJeudi,
      user_id: userId,
      pseudo,
      statut: "actif",
    },
    { onConflict: "date_jeudi,user_id", ignoreDuplicates: true },
  );
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function majStatutJoueurJeudiDb(
  dateJeudi: string,
  userId: string,
  statut: "actif" | "elimine",
  ordreElimination: number | null,
): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase
    .from("jeudi_live_joueurs")
    .update({ statut, ordre_elimination: ordreElimination })
    .eq("date_jeudi", dateJeudi)
    .eq("user_id", userId);

  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
