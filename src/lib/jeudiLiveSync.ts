import { supabase } from "./supabase";
import type { JoueurJeudiLive } from "./jeudiLive";

export interface SyncResult {
  ok: boolean;
  message?: string;
}

export async function chargerJoueursJeudiDb(dateJeudi: string): Promise<JoueurJeudiLive[]> {
  const { data, error } = await supabase
    .from("jeudi_live_joueurs")
    .select("joueur_id, pseudo, statut, ordre_elimination")
    .eq("date_jeudi", dateJeudi);

  if (error || !Array.isArray(data)) {
    return [];
  }

  return data
    .filter((row) => Boolean(row.joueur_id))
    .map((row) => ({
      id: String(row.joueur_id),
      pseudo: String(row.pseudo || "Membre"),
      statut: row.statut === "elimine" ? "elimine" : "actif",
      ordreElimination:
        typeof row.ordre_elimination === "number" ? row.ordre_elimination : undefined,
    }));
}

export async function inscrireJoueurJeudiDb(
  dateJeudi: string,
  joueurId: string,
  pseudo: string,
): Promise<SyncResult> {
  const { error } = await supabase.from("jeudi_live_joueurs").upsert(
    {
      date_jeudi: dateJeudi,
      joueur_id: joueurId,
      pseudo,
      statut: "actif",
      ordre_elimination: null,
    },
    { onConflict: "date_jeudi,joueur_id" },
  );

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function desinscrireJoueurJeudiDb(
  dateJeudi: string,
  joueurId: string,
): Promise<SyncResult> {
  const { error } = await supabase
    .from("jeudi_live_joueurs")
    .delete()
    .eq("date_jeudi", dateJeudi)
    .eq("joueur_id", joueurId);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function majStatutJoueurJeudiDb(
  dateJeudi: string,
  joueurId: string,
  statut: "actif" | "elimine",
  ordreElimination: number | null,
): Promise<SyncResult> {
  const { error } = await supabase
    .from("jeudi_live_joueurs")
    .update({
      statut,
      ordre_elimination: statut === "elimine" ? ordreElimination : null,
    })
    .eq("date_jeudi", dateJeudi)
    .eq("joueur_id", joueurId);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}
