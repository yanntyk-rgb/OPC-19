import { type SyntheticEvent } from "react";
import { INFOS_STATUTS, type Evenement, type NiveauSanction, type Sexe } from "../data/clubData";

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
  role: "bureau" | "membre";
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
}

export interface FormMembreBureau {
  prenom: string;
  nom: string;
  pseudo: string;
  telephone: string;
  age: string;
  sexe: Sexe;
}

interface DocumentBureau {
  id: string;
  titre: string;
  reference: string;
  dateMiseAJour: string;
  resume: string;
  fichierUrl: string;
}

const DOCUMENTS_BUREAU: DocumentBureau[] = [
  {
    id: "statuts-2026-v3",
    titre: "Statuts de l'association (Loi 1901)",
    reference: "Statuts_OPC_Larche_2026-v3.pdf",
    dateMiseAJour: "30 octobre 2026",
    resume:
      "Mise à jour des statuts initiaux du 30 septembre 2019 — Siège : 30 Grande Rue Alexis Jaubert, 19600 Larche ; CA de 7 membres élus pour 2 ans ; articles 1 à 15 et signatures.",
    fichierUrl: "/docs/Statuts_OPC_Larche_2026-v3.pdf",
  },
];

interface BureauTabProps {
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
  onChangerStatut: (id: string, statut: StatutEtenduBureau) => Promise<void>;
  onToggleAssoConnect: (id: string, actuel: boolean) => Promise<void>;
  onSanctionProgressive: (p: ProfilBureauItem) => Promise<void>;
  onIntegrerTournoi: (p: ProfilBureauItem) => Promise<void>;
  onActualiser: () => Promise<void>;
  onCopierLien: () => Promise<void>;
}

export function BureauTab({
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
  onChangerStatut,
  onToggleAssoConnect,
  onSanctionProgressive,
  onIntegrerTournoi,
  onActualiser,
  onCopierLien,
}: BureauTabProps) {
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
                    onClick={() => onSupprimerMembre(p)}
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

      {/* Sous-onglet 2 : Membres OPC saison 2026-2027 */}
      {sousBureau === "membres_2026_2027" && (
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
                          <form onSubmit={(e) => onEnregistrerMembre(e, p.id)} className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                placeholder="Prénom"
                                value={formMembreBureau.prenom}
                                onChange={(e) =>
                                  onChangeFormMembreBureau({ ...formMembreBureau, prenom: e.target.value })
                                }
                                className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                              />
                              <input
                                placeholder="Nom"
                                value={formMembreBureau.nom}
                                onChange={(e) =>
                                  onChangeFormMembreBureau({ ...formMembreBureau, nom: e.target.value })
                                }
                                className="rounded-lg border border-slate-700 bg-[#0B121A] px-2.5 py-1.5 text-white"
                              />
                              <input
                                placeholder="Pseudo"
                                value={formMembreBureau.pseudo}
                                onChange={(e) =>
                                  onChangeFormMembreBureau({ ...formMembreBureau, pseudo: e.target.value })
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
                                  onChangeFormMembreBureau({ ...formMembreBureau, age: e.target.value })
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
                            onClick={() => onChangerStatut(p.id, estSommeil ? "actif" : "sommeil")}
                            className="rounded bg-indigo-500/80 px-2.5 py-1.5 font-bold text-white"
                          >
                            {estSommeil ? "Réactiver" : "Mettre en sommeil"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSupprimerMembre(p)}
                            className="rounded bg-rose-600 px-2.5 py-1.5 font-bold text-white"
                          >
                            Supprimer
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
      )}

      {/* Sous-onglet 3 : Documents administratifs du Bureau (Statuts PDF) */}
      {sousBureau === "documents" && (
        <div className="space-y-3 rounded-2xl border border-amber-400/35 bg-[#0B121A]/85 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-amber-300">
                Documents administratifs du Bureau
              </h2>
              <p className="text-[11px] text-slate-400">
                Accès strictement réservé aux membres du Bureau
              </p>
            </div>
            <span className="rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              Privé Bureau
            </span>
          </div>

          {DOCUMENTS_BUREAU.map((doc) => (
            <div
              key={doc.id}
              className="space-y-3 rounded-xl border border-slate-800 bg-[#070D14]/90 p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-white">{doc.titre}</p>
                  <p className="text-[11px] text-cyan-300">
                    {doc.reference} • MAJ {doc.dateMiseAJour}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <a
                    href={doc.fichierUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-cyan-400 px-3 py-1.5 text-[11px] font-bold text-slate-950"
                  >
                    Ouvrir PDF
                  </a>
                  <a
                    href={doc.fichierUrl}
                    download={doc.reference}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-slate-200"
                  >
                    Télécharger
                  </a>
                </div>
              </div>
              <p className="leading-relaxed text-slate-300">{doc.resume}</p>
              <iframe
                src={`${doc.fichierUrl}#toolbar=1`}
                title={doc.titre}
                className="h-80 w-full rounded-lg border border-slate-800 bg-[#0B121A]"
              />
            </div>
          ))}
        </div>
      )}

      {/* Pied de page : Infos statuts */}
      <div className="space-y-1 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-4 text-xs text-slate-300 backdrop-blur-md">
        <p className="font-bold text-white">{INFOS_STATUTS.titre}</p>
        <p>
          {INFOS_STATUTS.siege} • MAJ {INFOS_STATUTS.maj} • {INFOS_STATUTS.inscription}
        </p>
      </div>
    </section>
  );
}
