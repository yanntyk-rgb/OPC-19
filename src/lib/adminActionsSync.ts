import { supabase } from "./supabase";

export interface JoueurDecouverte {
  id: string;
  date_evenement: string;
  type_epreuve: "regulier" | "gachette";
  pseudo: string;
  prenom: string | null;
  nom: string | null;
  notes: string | null;
  statut: "actif" | "elimine";
  ordre_elimination: number | null;
}

export async function chargerJoueursDecouverteDb(dateIso: string): Promise<JoueurDecouverte[]> {
  const { data, error } = await supabase
    .from("joueurs_decouverte")
    .select("id, date_evenement, type_epreuve, pseudo, prenom, nom, notes, statut, ordre_elimination")
    .eq("date_evenement", dateIso)
    .order("created_at", { ascending: true });

  if (error || !Array.isArray(data)) return [];
  return data as JoueurDecouverte[];
}

export async function ajouterJoueurDecouverteDb(payload: {
  date_evenement: string;
  type_epreuve: "regulier" | "gachette";
  pseudo: string;
  prenom?: string;
  nom?: string;
  notes?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase.from("joueurs_decouverte").insert({
    date_evenement: payload.date_evenement,
    type_epreuve: payload.type_epreuve,
    pseudo: payload.pseudo.trim(),
    prenom: payload.prenom?.trim() || null,
    nom: payload.nom?.trim() || null,
    notes: payload.notes?.trim() || null,
    statut: "actif",
  });
  return error ? { ok: false, message: error.message } : { ok: true };
}

export async function supprimerJoueurDecouverteDb(id: string): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase.from("joueurs_decouverte").delete().eq("id", id);
  return error ? { ok: false, message: error.message } : { ok: true };
}

/**
 * Suppression du compte uniquement : l'utilisateur perd l'accès à l'appli,
 * mais reste visible dans les classements pour information.
 */
export async function supprimerCompteGarderClassementDb(userId: string): Promise<{
  ok: boolean;
  message?: string;
}> {
  const { error } = await supabase
    .from("profils")
    .update({
      role: "membre",
      statut: "radie",
      archive_classement: true,
      supprime_le: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) return { ok: false, message: error.message };

  // Optionnel : appelle une Edge Function pour révoquer/supprimer auth.users
  await supabase.functions.invoke("admin-purge-auth-user", { body: { userId } }).catch(() => {});
  return { ok: true };
}

/**
 * Suppression intégrale : retire le joueur des classements, agendas, stacks et profils.
 */
export async function supprimerJoueurIntegralementDb(userId: string): Promise<{
  ok: boolean;
  message?: string;
}> {
  await Promise.all([
    supabase.from("jeudi_live_joueurs").delete().eq("user_id", userId),
    supabase.from("agenda_inscriptions").delete().eq("user_id", userId),
    supabase.from("gachette_stacks").delete().eq("joueur_id", userId),
    supabase.from("interclub_resultats").delete().eq("joueur_id", userId),
  ]);

  const { error } = await supabase.from("profils").delete().eq("id", userId);
  if (error) return { ok: false, message: error.message };

  await supabase.functions.invoke("admin-purge-auth-user", { body: { userId } }).catch(() => {});
  return { ok: true };
}

/**
 * Remise à zéro de fin/début de saison :
 * - Efface classements, agendas, stacks, interclub et découvertes
 * - Supprime les joueurs/bureau ; si inclureAdmin = false, conserve le compte admin
 */
export async function reinitialiserSaisonDb(options: {
  inclureAdmin: boolean;
  adminUserId?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const deletions = await Promise.all([
    supabase.from("jeudi_live_joueurs").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
    supabase.from("agenda_inscriptions").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
    supabase.from("gachette_stacks").delete().neq("joueur_id", ""),
    supabase.from("interclub_resultats").delete().neq("joueur_id", ""),
    supabase.from("joueurs_decouverte").delete().neq("id", "00000000-0000-0000-0000-000000000000"),
  ]);

  const errTable = deletions.find((d) => d.error)?.error;
  if (errTable) return { ok: false, message: errTable.message };

  let req = supabase.from("profils").delete();
  if (!options.inclureAdmin && options.adminUserId) {
    req = req.neq("id", options.adminUserId);
  } else {
    req = req.neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { error } = await req;
  if (error) return { ok: false, message: error.message };

  await supabase.functions
    .invoke("admin-reset-saison-auth", {
      body: { inclureAdmin: options.inclureAdmin, keepUserId: options.adminUserId },
    })
    .catch(() => {});

  return { ok: true };
}
