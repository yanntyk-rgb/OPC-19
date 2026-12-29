import { useState, type SyntheticEvent } from "react";
import { INFOS_STATUTS, type Evenement, type NiveauSanction, type Sexe } from "../data/clubData";
import type { RoleCompte } from "../lib/supabase";

export type SousBureau = "en_attente" | "membres_2026_2027" | "documents";
export type StatutEtenduBureau =
  | "en_attente"
  | "actif"
  | "membre_honneur"
  | "refuse"
  | "exclu_temp"
  | "radie"
  | "sommeil";

export interface ProfilBureauItem {
  id: string;
  email: string | null;
  role: RoleCompte;
  statut: StatutEtenduBureau;
  sanction: NiveauSanction;
  asso_connect_ok: boolean;
  photo_url: string | null;
  prenom: string | null;
  nom: string | null;
  pseudo: string | null;
  telephone: string | null;
  age: number | null;
  sexe: string | null;
  archive_classement?: boolean;
}

export interface FormMembreBureau {
  prenom: string;
  nom: string;
  pseudo: string;
  telephone: string;
  age: string;
  sexe: Sexe;
}

export interface JoueurDecouverteItem {
  id: string;
  pseudo: string;
  prenom?: string | null;
  nom?: string | null;
  type_epreuve: "regulier" | "gachette";
  notes?: string | null;
}

interface BureauTabProps {
  estAdmin?: boolean;
  onChangerRole?: (id: string, role: RoleCompte) => Promise<void> | void;
  demandesEnAttente: ProfilBureauItem[];
  membresSaison2026: ProfilBureauItem[];
  sousBureau: SousBureau;
  onChangeSousBureau: (sous: SousBureau) => void;
  rechercheMembre: string;
  onChangeRechercheMembre: (val: string) => void;
  evenements: Evenement[];
  tournoiCibleBureau: string;
  onChangeTournoiCible: (id: string) => void;
  membreSelectionneId: string | null;
  onToggleFicheMembre: (p: ProfilBureauItem) => void;
  editionMembreBureau: boolean;
  onSetEditionMembreBureau: (val: boolean) => void;
  formMembreBureau: FormMembreBureau;
  onChangeFormMembreBureau: (form: FormMembreBureau) => void;
  onEnregistrerMembre: (e: SyntheticEvent<HTMLFormElement>, id: string) => Promise<void>;
  onSupprimerMembre: (p: ProfilBureauItem) => Promise<void>;
  onSupprimerCompteGarderClassement?: (p: ProfilBureauItem) => Promise<void>;
  onSupprimerJoueurIntegralement?: (p: ProfilBureauItem) => Promise<void>;
  onReinitialiserSaison?: (inclureBureau: boolean) => Promise<void>;
  joueursDecouverte?: JoueurDecouverteItem[];
  onAjouterDecouverte?: (payload: {
    pseudo: string;
    prenom?: string;
    nom?: string;
    type_epreuve: "regulier" | "gachette";
    notes?: string;
  }) => Promise<void>;
  onSupprimerDecouverte?: (id: string) => Promise<void>;
  onChangerStatut: (id: string, statut: StatutEtenduBureau) => Promise<void>;
  onToggleAssoConnect: (id: string, actuel: boolean) => Promise<void>;
  onSanctionProgressive: (p: ProfilBureauItem) => Promise<void>;
  onIntegrerTournoi: (p: ProfilBureauItem) => Promise<void>;
  onActualiser: () => Promise<void>;
  onCopierLien: () => Promise<void>;
}

type ActionCritique =
  | {
      type: "compte_classement";
      membre: ProfilBureauItem;
      titre: string;
      description: string;
      motCle: string;
      bouton: string;
    }
  | {
      type: "integral";
      membre: ProfilBureauItem;
      titre: string;
      description: string;
      motCle: string;
      bouton: string;
    }
  | {
      type: "reset_saison";
      inclureBureau: boolean;
      titre: string;
      description: string;
      motCle: string;
      bouton: string;
    };

export function BureauTab({
  estAdmin = false,
  onChangerRole,
  demandesEnAttente,
  membresSaison2026,
  sousBureau,
  onChangeSousBureau,
  rechercheMembre,
  onChangeRechercheMembre,
  evenements,
  tournoiCibleBureau,
  onChangeTournoiCible,
  membreSelectionneId,
  onToggleFicheMembre,
  editionMembreBureau,
  onSetEditionMembreBureau,
  formMembreBureau,
  onChangeFormMembreBureau,
  onEnregistrerMembre,
  onSupprimerMembre,
  onSupprimerCompteGarderClassement,
  onSupprimerJoueurIntegralement,
  onReinitialiserSaison,
  joueursDecouverte = [],
  onAjouterDecouverte,
  onSupprimerDecouverte,
  onChangerStatut,
  onToggleAssoConnect,
  onSanctionProgressive,
  onIntegrerTournoi,
  onActualiser,
  onCopierLien,
}: BureauTabProps) {
  const [afficherApercuStatuts, setAfficherApercuStatuts] = useState(false);
  const [afficherApercuReglement, setAfficherApercuReglement] = useState(false);

  // Journée découverte (sans compte)
  const [decPseudo, setDecPseudo] = useState("");
  const [decPrenom, setDecPrenom] = useState("");
  const [decNom, setDecNom] = useState("");
  const [decEpreuve, setDecEpreuve] = useState<"regulier" | "gachette">("regulier");
  const [decNotes, setDecNotes] = useState("");
  const [ajoutDecEnCours, setAjoutDecEnCours] = useState(false);

  // Reset saison
  const [inclureBureauReset, setinclureBureauReset] = useState(false);

  // Modale de double confirmation anti-fausse manipulation
  const [actionCritique, setActionCritique] = useState<ActionCritique | null>(null);
  const [confirmCoche, setConfirmCoche] = useState(false);
  const [confirmMotCle, setConfirmMotCle] = useState("");
  const [execCritiqueEnCours, setExecCritiqueEnCours] = useState(false);

  const ouvrirActionCritique = (action: ActionCritique) => {
    setConfirmCoche(false);
    setConfirmMotCle("");
    setActionCritique(action);
  };

  const fermerActionCritique = () => {
    if (execCritiqueEnCours) return;
    setActionCritique(null);
    setConfirmCoche(false);
    setConfirmMotCle("");
  };

  const validerActionCritique = async () => {
    if (!actionCritique || execCritiqueEnCours) return;
    const ok =
      confirmCoche && confirmMotCle.trim().toUpperCase() === actionCritique.motCle.toUpperCase();
    if (!ok) return;

    setExecCritiqueEnCours(true);
    try {
      if (actionCritique.type === "compte_classement") {
        if (onSupprimerCompteGarderClassement) {
          await onSupprimerCompteGarderClassement(actionCritique.membre);
        } else {
          await onSupprimerMembre(actionCritique.membre);
        }
      } else if (actionCritique.type === "integral") {
        if (onSupprimerJoueurIntegralement) {
          await onSupprimerJoueurIntegralement(actionCritique.membre);
        } else {
          await onSupprimerMembre(actionCritique.membre);
        }
      } else if (actionCritique.type === "reset_saison" && onReinitialiserSaison) {
        await onReinitialiserSaison(actionCritique.inclureBureau);
      }
      setActionCritique(null);
      setConfirmCoche(false);
      setConfirmMotCle("");
    } finally {
      setExecCritiqueEnCours(false);
    }
  };

  const soumettreDecouverte = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!onAjouterDecouverte || !decPseudo.trim() || ajoutDecEnCours) return;
    setAjoutDecEnCours(true);
    try {
      await onAjouterDecouverte({
        pseudo: decPseudo.trim(),
        prenom: decPrenom.trim() || undefined,
        nom: decNom.trim() || undefined,
        type_epreuve: decEpreuve,
        notes: decNotes.trim() || undefined,
      });
      setDecPseudo("");
      setDecPrenom("");
      setDecNom("");
      setDecNotes("");
    } finally {
      setAjoutDecEnCours(false);
    }
  };

  const actionValide =
    actionCritique !== null &&
    confirmCoche &&
    confirmMotCle.trim().toUpperCase() === actionCritique.motCle.toUpperCase();

  return (
    <section className="space-y-4">
      {/* En-tête & lien d'inscription */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/40 bg-[#0B121A]/80 p-4 shadow-lg shadow-black/40 backdrop-blur-md">
        <div>
          <h1 className="text-sm font-extrabold text-amber-300">Espace Bureau OPC 19</h1>
          <p className="text-xs text-slate-400">
            {demandesEnAttente.length} demande(s) en attente dans Supabase
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onActualiser}
            className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 transition active:scale-[0.98]"
          >
            Actualiser
          </button>
          <button
            type="button"
            onClick={onCopierLien}
            className="rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950 transition active:scale-[0.98]"
          >
            Copier le lien
          </button>
        </div>
      </div>

      {/* Navigation des 3 sous-onglets Bureau */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onChangeSousBureau("en_attente")}
          className={`rounded-xl px-2 py-2.5 text-xs font-extrabold transition active:scale-[0.98] ${
            sousBureau === "en_attente"
              ? "bg-rose-500 text-white shadow-md shadow-rose-500/25"
              : "border border-slate-700 bg-[#0B121A]/80 text-slate-300"
          }`}
        >
          En attente ({demandesEnAttente.length})
        </button>
        <button
          type="button"
          onClick={() => onChangeSousBureau("membres_2026_2027")}
          className={`rounded-xl px-2 py-2.5 text-xs font-extrabold transition active:scale-[0.98] ${
            sousBureau === "membres_2026_2027"
              ? "bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/20"
              : "border border-slate-700 bg-[#0B121A]/80 text-slate-300"
          }`}
        >
          Membres 26-27
        </button>
        <button
          type="button"
          onClick={() => onChangeSousBureau("documents")}
          className={`rounded-xl px-2 py-2.5 text-xs font-extrabold transition active:scale-[0.98] ${
            sousBureau === "documents"
              ? "bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20"
              : "border border-slate-700 bg-[#0B121A]/80 text-slate-300"
          }`}
        >
          Documents
        </button>
      </div>

      {/* Sous-onglet 1 : Demandes en attente */}
      {sousBureau === "en_attente" && (
        <div className="space-y-3 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 backdrop-blur-md">
          <h2 className="text-sm font-extrabold text-white">Demandes en attente de validation</h2>
          {demandesEnAttente.length === 0 ? (
            <p className="text-xs text-slate-400">
              Aucune demande en attente. Tous les membres validés sont classés dans le dossier « Membres 26-27 ».
            </p>
          ) : (
            demandesEnAttente.map((p) => (
              <div
                key={p.id}
                className="space-y-2 rounded-xl border border-rose-500/35 bg-[#070D14]/85 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white">
                    {p.pseudo || p.email || p.id}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({p.prenom ?? ""} {p.nom ?? ""} • {p.email ?? "sans email"})
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleAssoConnect(p.id, p.asso_connect_ok)}
                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                      p.asso_connect_ok
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    AssoConnect {p.asso_connect_ok ? "OK" : "Non"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangerStatut(p.id, "actif")}
                    className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition active:scale-[0.98]"
                  >
                    Valider & classer 2026-2027
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangerStatut(p.id, "refuse")}
                    className="rounded bg-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-200 transition active:scale-[0.98]"
                  >
                    Refuser
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      ouvrirActionCritique({
                        type: "integral",
                        membre: p,
                        titre: "Suppression intégrale de la demande",
                        description: `Supprime définitivement la fiche et les données de ${p.pseudo || p.email || p.id}.`,
                        motCle: "SUPPRIMER",
                        bouton: "Supprimer intégralement",
                      })
                    }
                    className="rounded bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white transition active:scale-[0.98]"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Sous-onglet 2 : Membres OPC saison 2026-2027 + Journée découverte */}
      {sousBureau === "membres_2026_2027" && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-cyan-500/30 bg-[#0B121A]/85 p-4 backdrop-blur-md">
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-extrabold text-cyan-300">
                Dossier — Membres OPC saison 2026-2027 ({membresSaison2026.length})
              </h2>
              <input
                type="search"
                value={rechercheMembre}
                onChange={(e) => onChangeRechercheMembre(e.target.value)}
                placeholder="Rechercher un joueur (pseudo, nom, prénom, e-mail)..."
                className="w-full rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-xs text-white"
              />
            </div>

            {membresSaison2026.length === 0 ? (
              <p className="text-xs text-slate-400">Aucun membre trouvé.</p>
            ) : (
              <div className="space-y-2.5">
                {membresSaison2026.map((p) => {
                  const ouvert = membreSelectionneId === p.id;
                  const estSommeil = p.statut === "sommeil";
                  return (
                    <div
                      key={p.id}
                      className="space-y-2 rounded-xl border border-slate-800 bg-[#070D14]/90 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFicheMembre(p)}
                          className="text-left"
                        >
                          <p className="text-sm font-bold text-white">
                            {p.pseudo || p.email || p.id}{" "}
                            <span
                              className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                p.statut === "actif"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : estSommeil
                                  ? "bg-slate-700 text-slate-300"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {estSommeil ? "En sommeil" : p.statut}
                            </span>
                            <span className="ml-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                              {p.role}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {p.prenom ?? ""} {p.nom ?? ""} • {p.sanction}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleFicheMembre(p)}
                          className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-bold text-cyan-200"
                        >
                          {ouvert ? "Fermer" : "Ouvrir fiche"}
                        </button>
                      </div>

                      {ouvert && (
                        <div className="space-y-3 border-t border-slate-800 pt-3 text-xs">
                          {editionMembreBureau ? (
                            <form
                              onSubmit={(e) => onEnregistrerMembre(e, p.id)}
                              className="space-y-2"
                            >
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  placeholder="Prénom"
                                  value={formMembreBureau.prenom}
                                  onChange={(e) =>
                                    onChangeFormMembreBureau({
                                      ...formMembreBureau,
                                      prenom: e.target.value,
                                    })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                                />
                                <input
                                  placeholder="Nom"
                                  value={formMembreBureau.nom}
                                  onChange={(e) =>
                                    onChangeFormMembreBureau({
                                      ...formMembreBureau,
                                      nom: e.target.value,
                                    })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                                />
                                <input
                                  placeholder="Pseudo"
                                  value={formMembreBureau.pseudo}
                                  onChange={(e) =>
                                    onChangeFormMembreBureau({
                                      ...formMembreBureau,
                                      pseudo: e.target.value,
                                    })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                                />
                                <input
                                  placeholder="Téléphone"
                                  value={formMembreBureau.telephone}
                                  onChange={(e) =>
                                    onChangeFormMembreBureau({
                                      ...formMembreBureau,
                                      telephone: e.target.value,
                                    })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                                />
                                <input
                                  type="number"
                                  placeholder="Âge"
                                  value={formMembreBureau.age}
                                  onChange={(e) =>
                                    onChangeFormMembreBureau({
                                      ...formMembreBureau,
                                      age: e.target.value,
                                    })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                                />
                                <select
                                  value={formMembreBureau.sexe}
                                  onChange={(e) =>
                                    onChangeFormMembreBureau({
                                      ...formMembreBureau,
                                      sexe: e.target.value as Sexe,
                                    })
                                  }
                                  className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                                >
                                  <option value="Homme">Homme</option>
                                  <option value="Femme">Femme</option>
                                  <option value="Autre / Non précisé">Autre / Non précisé</option>
                                </select>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="submit"
                                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                                >
                                  Enregistrer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSetEditionMembreBureau(false)}
                                  className="rounded-lg bg-slate-700 px-3 py-1.5 font-bold text-slate-200"
                                >
                                  Annuler
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="space-y-1 text-slate-300">
                              <p>
                                E-mail : <strong>{p.email || "Non renseigné"}</strong> • Tél :{" "}
                                <strong>{p.telephone || "Non renseigné"}</strong>
                              </p>
                              <p>
                                Âge : {p.age ? `${p.age} ans` : "—"} • Sexe : {p.sexe || "—"}
                              </p>
                            </div>
                          )}

                          {estAdmin && onChangerRole && (
                            <label className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/35 bg-[#0B121A] px-3 py-2 text-xs">
                              <span className="font-semibold text-amber-200">Rôle du compte</span>
                              <select
                                value={p.role}
                                onChange={(e) =>
                                  onChangerRole(p.id, e.target.value as RoleCompte)
                                }
                                className="rounded-lg border border-sky-300/35 bg-[#0F3970] px-2.5 py-1 text-xs font-bold text-white"
                              >
                                <option value="membre">membre</option>
                                <option value="bureau">bureau</option>
                                <option value="admin">admin</option>
                              </select>
                            </label>
                          )}

                          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0B121A] p-2">
                            <select
                              value={tournoiCibleBureau}
                              onChange={(e) => onChangeTournoiCible(e.target.value)}
                              className="flex-1 rounded-lg border border-slate-700 bg-[#070D14] px-2 py-1.5 text-[11px] text-white"
                            >
                              {evenements.map((ev) => (
                                <option key={ev.id} value={ev.id}>
                                  {ev.titre} ({ev.type})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onIntegrerTournoi(p)}
                              className="rounded-lg bg-cyan-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
                            >
                              Intégrer au tournoi
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSetEditionMembreBureau(true)}
                              className="rounded bg-slate-700 px-2.5 py-1.5 font-bold text-white"
                            >
                              Modifier la fiche
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleAssoConnect(p.id, p.asso_connect_ok)}
                              className={`rounded px-2.5 py-1.5 font-bold ${
                                p.asso_connect_ok
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              AssoConnect {p.asso_connect_ok ? "OK" : "Non"}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSanctionProgressive(p)}
                              className="rounded bg-amber-400 px-2.5 py-1.5 font-bold text-slate-950"
                            >
                              Avertissement / Sanction
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onChangerStatut(p.id, estSommeil ? "actif" : "sommeil")
                              }
                              className="rounded bg-indigo-500/80 px-2.5 py-1.5 font-bold text-white"
                            >
                              {estSommeil ? "Réactiver" : "Mettre en sommeil"}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5 border-t border-slate-800 pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                ouvrirActionCritique({
                                  type: "compte_classement",
                                  membre: p,
                                  titre: "Supprimer le compte (garder classements)",
                                  description: `${p.pseudo || p.email || p.id} sortira de l'appli et devra recréer un compte validé par le Bureau, mais restera visible dans les classements pour information.`,
                                  motCle: "COMPTE",
                                  bouton: "Retirer le compte",
                                })
                              }
                              className="rounded bg-amber-600/90 px-2.5 py-1.5 font-bold text-white"
                            >
                              Supprimer compte (garder classements)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                ouvrirActionCritique({
                                  type: "integral",
                                  membre: p,
                                  titre: "Suppression intégrale du joueur",
                                  description: `${p.pseudo || p.email || p.id} sera effacé de la fiche, des agendas, des stacks et des classements.`,
                                  motCle: "SUPPRIMER",
                                  bouton: "Suppression intégrale",
                                })
                              }
                              className="rounded bg-rose-600 px-2.5 py-1.5 font-bold text-white"
                            >
                              Suppression intégrale
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Journée découverte (sans création de compte) */}
          {onAjouterDecouverte && (
            <div className="space-y-3 rounded-2xl border border-emerald-400/35 bg-[#0B121A]/85 p-4 text-xs backdrop-blur-md">
              <h2 className="text-sm font-extrabold text-emerald-300">
                🎟️ Journée découverte (sans compte)
              </h2>
              <form onSubmit={soumettreDecouverte} className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Pseudo *"
                    value={decPseudo}
                    onChange={(e) => setDecPseudo(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-white"
                  />
                  <select
                    value={decEpreuve}
                    onChange={(e) => setDecEpreuve(e.target.value as "regulier" | "gachette")}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-white"
                  >
                    <option value="regulier">Jeudi régulier</option>
                    <option value="gachette">La Gachette</option>
                  </select>
                  <input
                    placeholder="Prénom"
                    value={decPrenom}
                    onChange={(e) => setDecPrenom(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-white"
                  />
                  <input
                    placeholder="Nom"
                    value={decNom}
                    onChange={(e) => setDecNom(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Note (ex : invité par Alain)"
                    value={decNotes}
                    onChange={(e) => setDecNotes(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-white"
                  />
                  <button
                    type="submit"
                    disabled={ajoutDecEnCours}
                    className="rounded-xl bg-emerald-400 px-4 py-2 font-extrabold text-slate-950 disabled:opacity-50"
                  >
                    {ajoutDecEnCours ? "Ajout..." : "Ajouter"}
                  </button>
                </div>
              </form>

              {joueursDecouverte.length > 0 && (
                <div className="space-y-1.5 border-t border-slate-800 pt-2">
                  {joueursDecouverte.map((jd) => (
                    <div
                      key={jd.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070D14] px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-white">{jd.pseudo}</span>{" "}
                        <span className="text-[11px] text-emerald-300">({jd.type_epreuve})</span>
                        {jd.notes && (
                          <p className="text-[11px] text-slate-400">{jd.notes}</p>
                        )}
                      </div>
                      {onSupprimerDecouverte && (
                        <button
                          type="button"
                          onClick={() => onSupprimerDecouverte(jd.id)}
                          className="rounded bg-rose-600/80 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Retirer
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sous-onglet 3 : Documents administratifs + Remise à zéro de saison (Admin) */}
      {sousBureau === "documents" && (
        <section className="space-y-4 rounded-2xl border border-amber-300/45 bg-gradient-to-b from-[#134485]/94 to-[#0B2954]/94 p-4 text-xs text-sky-50 shadow-[0_18px_36px_-10px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/15 backdrop-blur-md">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-amber-200">
                  🔒 Statuts officiels (PDF lecture seule)
                </h2>
                <p className="text-[11px] text-sky-200">
                  Gestion simplifiée : fichier figé en lecture seule côté Bureau.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAfficherApercuStatuts((v) => !v)}
                  className="rounded-lg border border-sky-200/35 bg-gradient-to-b from-[#1F5EB0] to-[#134280] px-3 py-1.5 font-bold text-white shadow"
                >
                  {afficherApercuStatuts ? "Masquer" : "Aperçu"}
                </button>
                <a
                  href="/statuts-opc.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-amber-100/60 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] px-3 py-1.5 font-extrabold text-slate-950 shadow"
                >
                  Ouvrir PDF
                </a>
              </div>
            </div>
            {afficherApercuStatuts && (
              <iframe
                src="/statuts-opc.pdf"
                title="Statuts OPC 19 (lecture seule)"
                className="h-[380px] w-full rounded-xl border border-sky-300/35 bg-white"
              />
            )}
          </div>

          <div className="space-y-2.5 border-t border-sky-300/25 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-amber-200">
                  📄 Règlement intérieur (PDF lecture seule)
                </h2>
                <p className="text-[11px] text-sky-200">
                  OPC Larche La Feuillade — Articles 1 à 6 (approuvé par le CA).
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAfficherApercuReglement((v) => !v)}
                  className="rounded-lg border border-sky-200/35 bg-gradient-to-b from-[#1F5EB0] to-[#134280] px-3 py-1.5 font-bold text-white shadow"
                >
                  {afficherApercuReglement ? "Masquer" : "Aperçu"}
                </button>
                <a
                  href="/OPC_reglement_interieur.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-amber-100/60 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] px-3 py-1.5 font-extrabold text-slate-950 shadow"
                >
                  Ouvrir PDF
                </a>
              </div>
            </div>
            {afficherApercuReglement && (
              <iframe
                src="/OPC_reglement_interieur.pdf"
                title="Règlement intérieur OPC Larche La Feuillade"
                className="h-[380px] w-full rounded-xl border border-sky-300/35 bg-white"
              />
            )}
          </div>
<div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-300/20 pt-3">
        <div>
          <h2 className="text-sm font-extrabold text-amber-200">
            Annexe de gestion — Bureau &amp; Admin (PDF)
          </h2>
          <p className="text-[11px] text-sky-200">
            Procédures réservées au Bureau : validations, jeudi live, découverte, sanctions et reset.
          </p>
        </div>
        <a
          href="/annexe_bureau_opc19.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-200"
        >
          Ouvrir PDF
        </a>
      </div>
          {estAdmin && onReinitialiserSaison && (
            <div className="space-y-2.5 rounded-2xl border border-rose-400/50 bg-[#1B0B14]/85 p-3.5 border-t pt-3">
              <h2 className="text-sm font-extrabold text-rose-300">
                ⚠️ Remise à zéro de saison (Admin uniquement)
              </h2>
              <p className="text-[11px] text-rose-100/85">
                Efface les classements, agendas, stacks et fiches membres pour démarrer une nouvelle saison.
              </p>
              <label className="flex items-center gap-2 text-xs text-rose-100">
                <input
                  type="checkbox"
                  checked={inclureBureauReset}
                  onChange={(e) => setinclureBureauReset(e.target.checked)}
                />
                Inclure aussi le compte Admin dans la suppression
              </label>
              <button
                type="button"
                onClick={() =>
                  ouvrirActionCritique({
                    type: "reset_saison",
                    inclureBureau: inclureBureauReset,
                    titre: "Remise à zéro complète de la saison",
                    description: inclureBureauReset
                      ? "Attention : tous les joueurs, le Bureau ET le compte Admin seront supprimés."
                      : "Tous les joueurs et membres du Bureau seront supprimés ; ton compte Admin sera conservé.",
                    motCle: "SAISON2027",
                    bouton: "Réinitialiser la saison",
                  })
                }
                className="rounded-xl bg-rose-600 px-4 py-2 font-extrabold text-white"
              >
                Réinitialiser la saison
              </button>
            </div>
          )}
        </section>
      )}

      {/* Pied de page : Infos statuts */}
      <div className="space-y-1 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 text-xs text-slate-300 backdrop-blur-md">
        <p className="font-bold text-white">{INFOS_STATUTS.titre}</p>
        <p>
          {INFOS_STATUTS.siege} • MAJ {INFOS_STATUTS.maj} • {INFOS_STATUTS.inscription}
        </p>
      </div>

      {/* Modale de double confirmation anti-fausse manipulation */}
      {actionCritique && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-rose-400/50 bg-[#0A192F] p-5 text-xs text-slate-100 shadow-2xl">
            <h3 className="text-base font-black text-rose-300">{actionCritique.titre}</h3>
            <p className="leading-relaxed text-slate-200">{actionCritique.description}</p>

            <label className="flex items-start gap-2 rounded-xl border border-slate-700 bg-[#071120] p-3">
              <input
                type="checkbox"
                checked={confirmCoche}
                onChange={(e) => setConfirmCoche(e.target.checked)}
                className="mt-0.5"
              />
              <span>Je confirme avoir vérifié cette décision et vouloir l’exécuter.</span>
            </label>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-amber-200">
                Tape <strong>{actionCritique.motCle}</strong> pour débloquer :
              </label>
              <input
                value={confirmMotCle}
                onChange={(e) => setConfirmMotCle(e.target.value)}
                placeholder={actionCritique.motCle}
                className="w-full rounded-xl border border-slate-600 bg-[#071120] px-3 py-2 text-sm font-bold text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={fermerActionCritique}
                className="rounded-xl bg-slate-700 px-4 py-2 font-bold text-slate-100"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!actionValide || execCritiqueEnCours}
                onClick={validerActionCritique}
                className="rounded-xl bg-rose-600 px-4 py-2 font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {execCritiqueEnCours ? "Traitement..." : actionCritique.bouton}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
