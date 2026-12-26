import { supabase } from "./supabase";

export type StatutAgendaInscription = "inscrit" | "preinscrit" | "sorti";

export interface AgendaInscriptionDb {
  id: string;
  evenement_id: string;
  user_id: string;
  pseudo: string;
  statut: StatutAgendaInscription;
  stack_sortie: number | null;
  updated_at: string;
}

export async function chargerInscriptionsAgendaDb(): Promise<AgendaInscriptionDb[]> {
  const { data, error } = await supabase
    .from("agenda_inscriptions")
    .select("id, evenement_id, user_id, pseudo, statut, stack_sortie, updated_at");

  if (error || !Array.isArray(data)) {
    return [];
  }
  return data as AgendaInscriptionDb[];
}

export async function upsertInscriptionAgendaDb(params: {
  evenementId: string;
  userId: string;
  pseudo: string;
  statut: StatutAgendaInscription;
  stackSortie?: number | null;
}): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase.from("agenda_inscriptions").upsert(
    {
      evenement_id: params.evenementId,
      user_id: params.userId,
      pseudo: params.pseudo.trim() || "Membre",
      statut: params.statut,
      stack_sortie: params.stackSortie ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "evenement_id,user_id" },
  );

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function supprimerInscriptionAgendaDb(
  evenementId: string,
  userId: string,
): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase
    .from("agenda_inscriptions")
    .delete()
    .eq("evenement_id", evenementId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}
