import { supabase } from "./supabase";

export interface ResultatInterclub {
  id?: string;
  dateEpreuve: string; // YYYY-MM-DD
  epreuveLabel: string;
  joueurId: string;
  pseudo: string;
  place: number;
  points: number;
  updatedAt?: string;
}

const CLE_CACHE_INTERCLUB = "opc-interclub-resultats-v1";

export function lireCacheInterclub(): ResultatInterclub[] {
  try {
    const raw = localStorage.getItem(CLE_CACHE_INTERCLUB);
    return raw ? (JSON.parse(raw) as ResultatInterclub[]) : [];
  } catch {
    return [];
  }
}

export function ecrireCacheInterclub(rows: ResultatInterclub[]): void {
  try {
    localStorage.setItem(CLE_CACHE_INTERCLUB, JSON.stringify(rows));
  } catch {
    // ignore storage quota errors
  }
}

export async function chargerResultatsInterclubDb(): Promise<ResultatInterclub[]> {
  const { data, error } = await supabase
    .from("interclub_resultats")
    .select("id, date_epreuve, epreuve_label, joueur_id, pseudo, place, points, updated_at")
    .order("date_epreuve", { ascending: false })
    .order("place", { ascending: true });

  if (error || !Array.isArray(data)) {
    return lireCacheInterclub();
  }

  const mapped: ResultatInterclub[] = data.map((row) => ({
    id: String(row.id),
    dateEpreuve: String(row.date_epreuve),
    epreuveLabel: String(row.epreuve_label || "Manche Interclub"),
    joueurId: String(row.joueur_id),
    pseudo: String(row.pseudo || "Membre"),
    place: Number(row.place) || 1,
    points: Number(row.points) || 0,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  }));

  ecrireCacheInterclub(mapped);
  return mapped;
}

export async function enregistrerResultatInterclubDb(
  row: ResultatInterclub,
): Promise<{ ok: boolean; message?: string }> {
  const payload = {
    date_epreuve: row.dateEpreuve,
    epreuve_label: row.epreuveLabel.trim() || `Interclub ${row.dateEpreuve}`,
    joueur_id: row.joueurId,
    pseudo: row.pseudo,
    place: Math.max(1, Math.round(row.place)),
    points: Math.round(row.points),
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("interclub_resultats")
    .upsert(payload, { onConflict: "date_epreuve,joueur_id" });

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function supprimerResultatInterclubDb(
  dateEpreuve: string,
  joueurId: string,
): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase
    .from("interclub_resultats")
    .delete()
    .eq("date_epreuve", dateEpreuve)
    .eq("joueur_id", joueurId);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}
