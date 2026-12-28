import { supabase } from "./supabase";

export interface JoueurRadieOpc {
  id: string;
  pseudo: string;
  prenom?: string;
  nom?: string;
  email?: string;
  telephone?: string;
  motifRadiation: string;
  dateRadiation?: string;
  radiePar?: string;
}

export interface EntreeListeNoireRouge {
  id: string;
  nom: string;
  prenom: string;
  pseudo: string;
  telephone: string;
  email: string;
  club: string;
  motif: string;
  statut: "actif" | "reintegre";
  createdAt: string;
  reintegreAt?: string;
  reintegrePar?: string;
}

export function normaliserPseudoCanonique(pseudo: string): string {
  const propre = pseudo.trim();
  const cle = propre.toLowerCase().replace(/[._\s-]/g, "");
  if (cle === "yohan" || cle === "yoan") return "Yoan";
  return propre;
}

export async function verifierEmailRadie(email: string): Promise<{
  estRadie: boolean;
  motif: string;
}> {
  const propre = email.trim().toLowerCase();
  if (!propre) return { estRadie: false, motif: "" };

  const { data, error } = await supabase.rpc("verifier_statut_connexion", {
    p_email: propre,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return { estRadie: false, motif: "" };
  }

  const row = data[0] as { est_radie?: boolean; motif_radiation?: string | null };
  return {
    estRadie: Boolean(row.est_radie),
    motif: String(row.motif_radiation ?? "Radiation prononcée par le Bureau OPC."),
  };
}

export async function chargerJoueursRadiesOpc(): Promise<JoueurRadieOpc[]> {
  const { data, error } = await supabase
    .from("profils")
    .select("*")
    .eq("est_radie", true)
    .order("date_radiation", { ascending: false });

  if (error || !Array.isArray(data)) return [];

  return data.map((raw) => {
    const r = raw as Record<string, unknown>;
    return {
      id: String(r.id ?? ""),
      pseudo: normaliserPseudoCanonique(String(r.pseudo || r.prenom || "Membre")),
      prenom: r.prenom ? String(r.prenom) : undefined,
      nom: r.nom ? String(r.nom) : undefined,
      email: r.email ? String(r.email) : undefined,
      telephone: r.telephone ? String(r.telephone) : undefined,
      motifRadiation: String(r.motif_radiation || "Motif non précisé"),
      dateRadiation: r.date_radiation ? String(r.date_radiation) : undefined,
      radiePar: r.radie_par ? String(r.radie_par) : undefined,
    };
  });
}

export async function radierJoueurOpc(params: {
  profilId: string;
  motif: string;
  radiePar: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("profils")
    .update({
      est_radie: true,
      motif_radiation: params.motif.trim() || "Non-respect du règlement intérieur OPC",
      date_radiation: new Date().toISOString(),
      radie_par: params.radiePar,
    })
    .eq("id", params.profilId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function reintegrerJoueurOpc(
  profilId: string,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("profils")
    .update({
      est_radie: false,
      motif_radiation: null,
      date_radiation: null,
      radie_par: null,
    })
    .eq("id", profilId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function chargerListeNoireRouge(): Promise<EntreeListeNoireRouge[]> {
  const { data, error } = await supabase
    .from("liste_noire_rouge")
    .select("*")
    .eq("statut", "actif")
    .order("created_at", { ascending: false });

  if (error || !Array.isArray(data)) return [];

  return data.map((raw) => {
    const r = raw as Record<string, unknown>;
    return {
      id: String(r.id ?? ""),
      nom: String(r.nom ?? ""),
      prenom: String(r.prenom ?? ""),
      pseudo: String(r.pseudo ?? ""),
      telephone: String(r.telephone ?? ""),
      email: String(r.email ?? ""),
      club: String(r.club ?? ""),
      motif: String(r.motif ?? ""),
      statut: r.statut === "reintegre" ? "reintegre" : "actif",
      createdAt: String(r.created_at ?? ""),
      reintegreAt: r.reintegre_at ? String(r.reintegre_at) : undefined,
      reintegrePar: r.reintegre_par ? String(r.reintegre_par) : undefined,
    };
  });
}

export async function ajouterListeNoireRouge(params: {
  nom: string;
  prenom: string;
  pseudo?: string;
  telephone?: string;
  email?: string;
  club?: string;
  motif: string;
  ajoutePar: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("liste_noire_rouge").insert({
    nom: params.nom.trim(),
    prenom: params.prenom.trim(),
    pseudo: params.pseudo?.trim() || null,
    telephone: params.telephone?.trim() || null,
    email: params.email?.trim() || null,
    club: params.club?.trim() || null,
    motif: params.motif.trim(),
    statut: "actif",
    ajoute_par: params.ajoutePar,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function reintegrerListeNoireRouge(
  id: string,
  reintegrePar: string,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("liste_noire_rouge")
    .update({
      statut: "reintegre",
      reintegre_at: new Date().toISOString(),
      reintegre_par: reintegrePar,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
