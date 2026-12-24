import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { dateIsoParis, prochainJeudiIsoParis } from "../lib/dateOpc";
import { HorlogeOpc } from "./HorlogeOpc";
import {
  CALENDRIER_INTERCLUB_2026_27,
  CLUBS_INTERCLUB_2026_27,
  INTERCLUB_ETAPES_INFO,
  REGLES_INTERCLUB_2026_27,
  estJoueurOpc,
} from "../data/interclubOpc";
import { CLASSEMENT_JEUDI_INIT, type ResultatJeudi } from "../data/jeudiData";
import {
  CAVE_MAX_GACHETTE,
  STACK_INITIAL_GACHETTE,
  calculerClassementGachette,
} from "../data/laGachetteData";

export interface LigneClassement {
  rang: number;
  pseudo: string;
  points?: number;
  jetons?: number;
  club?: string;
}

export type CategorieEpreuve = "jeudi" | "secondaire" | "interclub";

export interface EpreuveResultat {
  id: string;
  categorie: CategorieEpreuve;
  titre: string;
  saison: string;
  date_epreuve: string;
  fichier_nom: string | null;
  fichier_url: string | null;
  classement: LigneClassement[];
}

interface TopTabProps {
  isBureau: boolean;
}

const BROUILLON_KEY = "opc_19_brouillon_epreuve_v1";

function parserClassement(
  texte: string,
  categorie: CategorieEpreuve
): LigneClassement[] {
  return texte
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l, idx) => {
      const [pseudo, val, club] = l.split(/[;,\t]/).map((s) => s.trim());
      const num = Number((val || "0").replace(/\s/g, "").replace(",", "."));
      return {
        rang: idx + 1,
        pseudo: pseudo || `Joueur ${idx + 1}`,
        points:
          categorie !== "secondaire"
            ? Number.isFinite(num)
              ? num
              : 0
            : undefined,
        jetons:
          categorie === "secondaire"
            ? Number.isFinite(num)
              ? num
              : 0
            : undefined,
        club: club || undefined,
      };
    });
}

export function TopTab({ isBureau }: TopTabProps) {
  const [ouvert, setOuvert] = useState<CategorieEpreuve | null>("jeudi");
  const [epreuves, setEpreuves] = useState<EpreuveResultat[]>([]);
  const [selectionId, setSelectionId] = useState<Record<CategorieEpreuve, string>>({
    jeudi: "",
    secondaire: "",
    interclub: "",
  });
  const [loading, setLoading] = useState(true);

  const [etapeInterclub, setEtapeInterclub] = useState<1 | 2>(1);
  const pseudosOpc: string[] = [];
  const [periodeJeudi, setPeriodeJeudi] = useState<
    "general" | "sept" | "oct" | "nov" | "dec"
  >("general");

  const classementJeudiFiltre: ResultatJeudi[] = [...CLASSEMENT_JEUDI_INIT].sort(
    (a, b) => {
      const valA = periodeJeudi === "general" ? a.totalGeneral : a[periodeJeudi];
      const valB = periodeJeudi === "general" ? b.totalGeneral : b[periodeJeudi];
      return valB - valA || a.rang - b.rang;
    }
  );

  const classementGachette = calculerClassementGachette();
  const [message, setMessage] = useState<string | null>(null);

  // Formulaire Bureau (création ou modification)
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categorie, setCategorie] = useState<CategorieEpreuve>("jeudi");
  const [titre, setTitre] = useState("");
  const [dateEpreuve, setDateEpreuve] = useState(() => dateIsoParis());
  const [fichier, setFichier] = useState<File | null>(null);
  const [texteClassement, setTexteClassement] = useState("");
  const [saving, setSaving] = useState(false);

  // Charger un brouillon local si présent
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BROUILLON_KEY);
      if (!raw) return;
      const b = JSON.parse(raw);
      if (b.categorie) setCategorie(b.categorie);
      if (typeof b.titre === "string") setTitre(b.titre);
      if (typeof b.dateEpreuve === "string") setDateEpreuve(b.dateEpreuve);
      if (typeof b.texteClassement === "string") {
        setTexteClassement(b.texteClassement);
      }
      if (b.editingId) setEditingId(b.editingId);
    } catch {
      // Ignore un brouillon corrompu
    }
  }, []);

  // Sauvegarde automatique du brouillon
  useEffect(() => {
    if (!isBureau) return;
    try {
      localStorage.setItem(
        BROUILLON_KEY,
        JSON.stringify({
          editingId,
          categorie,
          titre,
          dateEpreuve,
          texteClassement,
        })
      );
    } catch {
      // Ignore si stockage indisponible
    }
  }, [isBureau, editingId, categorie, titre, dateEpreuve, texteClassement]);

  const apercuClassement = useMemo(
    () => parserClassement(texteClassement, categorie),
    [texteClassement, categorie]
  );

  const chargerEpreuves = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("epreuves_resultats")
      .select("*")
      .order("date_epreuve", { ascending: false });

    if (error) {
      setMessage("Erreur chargement : " + error.message);
    } else {
      setEpreuves((data as EpreuveResultat[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    chargerEpreuves();
  }, []);

  const effacerBrouillon = () => {
    setEditingId(null);
    setTitre("");
    setDateEpreuve(dateIsoParis());
    setFichier(null);
    setTexteClassement("");
    localStorage.removeItem(BROUILLON_KEY);
  };

  const ouvrirModification = (ep: EpreuveResultat) => {
    setEditingId(ep.id);
    setCategorie(ep.categorie);
    setTitre(ep.titre);
    setDateEpreuve(ep.date_epreuve);
    setFichier(null);
    const lignesTexte = (ep.classement || [])
      .map((l) => {
        const val = ep.categorie === "secondaire" ? l.jetons ?? 0 : l.points ?? 0;
        return l.club ? `${l.pseudo};${val};${l.club}` : `${l.pseudo};${val}`;
      })
      .join("\n");
    setTexteClassement(lignesTexte);
    setShowForm(true);
    setMessage(null);
  };

  const enregistrerEpreuve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim()) return;
    setSaving(true);
    setMessage(null);

    let fichierNom: string | null = null;
    let fichierUrl: string | null = null;

    if (fichier) {
      const safeName = `${Date.now()}_${fichier.name.replace(/\s+/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("resultats-tournois")
        .upload(safeName, fichier);

      if (uploadError) {
        setMessage("Erreur upload fichier : " + uploadError.message);
        setSaving(false);
        return;
      }

      const { data: pub } = supabase.storage
        .from("resultats-tournois")
        .getPublicUrl(safeName);

      fichierNom = fichier.name;
      fichierUrl = pub.publicUrl;
    }

    const lignes = apercuClassement;

    if (editingId) {
      const payload: Partial<EpreuveResultat> = {
        categorie,
        titre: titre.trim(),
        saison: "2026-27",
        date_epreuve: dateEpreuve,
        classement: lignes,
      };
      if (fichierUrl) {
        payload.fichier_nom = fichierNom;
        payload.fichier_url = fichierUrl;
      }

      const { error } = await supabase
        .from("epreuves_resultats")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setMessage("Erreur modification : " + error.message);
      } else {
        effacerBrouillon();
        setShowForm(false);
        setMessage("Épreuve mise à jour.");
        await chargerEpreuves();
      }
    } else {
      const { error } = await supabase.from("epreuves_resultats").insert({
        categorie,
        titre: titre.trim(),
        saison: "2026-27",
        date_epreuve: dateEpreuve,
        fichier_nom: fichierNom,
        fichier_url: fichierUrl,
        classement: lignes,
      });

      if (error) {
        setMessage("Erreur enregistrement : " + error.message);
      } else {
        effacerBrouillon();
        setShowForm(false);
        setMessage("Épreuve ajoutée avec succès.");
        await chargerEpreuves();
      }
    }

    setSaving(false);
  };

  const supprimerEpreuve = async (id: string) => {
    if (!window.confirm("Supprimer cette épreuve et son classement ?")) return;
    const { error } = await supabase
      .from("epreuves_resultats")
      .delete()
      .eq("id", id);
    if (error) {
      setMessage("Erreur suppression : " + error.message);
    } else {
      if (editingId === id) effacerBrouillon();
      setMessage("Épreuve supprimée.");
      await chargerEpreuves();
    }
  };

  const categories: { id: CategorieEpreuve; label: string; sousTitre: string }[] = [
    {
      id: "jeudi",
      label: "Tournois du Jeudi",
      sousTitre: "Classement général & historiques de la saison",
    },
    {
      id: "secondaire",
      label: "La Gachette",
      sousTitre: `Stack initial ${STACK_INITIAL_GACHETTE.toLocaleString("fr-FR")} • Cave max ${CAVE_MAX_GACHETTE.toLocaleString("fr-FR")}`,
    },
    {
      id: "interclub",
      label: "Tournois Interclub",
      sousTitre: "Classement par manche & général OPC",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-black tracking-wide text-amber-300">
            Classements & Résultats
          </h2>
          <HorlogeOpc />
        </div>
        {isBureau && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            {showForm
              ? "Fermer"
              : editingId
              ? "Reprendre le brouillon"
              : "+ Ajouter une épreuve"}
          </button>
        )}
      </div>

      {message && (
        <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/50 px-3 py-2 text-xs text-cyan-200">
          {message}
        </div>
      )}

      {/* Formulaire Bureau (mobile-friendly, brouillon auto + aperçu) */}
      {isBureau && showForm && (
        <form
          onSubmit={enregistrerEpreuve}
          className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#0A1622] p-4 text-left"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-amber-300">
              {editingId ? "Modifier une épreuve" : "Nouvelle épreuve (brouillon auto)"}
            </p>
            <div className="flex flex-wrap gap-2">
              {categorie === "jeudi" && !editingId && (
                <button
                  type="button"
                  onClick={() => setDateEpreuve(prochainJeudiIsoParis())}
                  className="rounded border border-cyan-500/40 px-2 py-1 text-[11px] text-cyan-300 hover:bg-cyan-500/10"
                >
                  Date du jeudi
                </button>
              )}
              <button
                type="button"
                onClick={effacerBrouillon}
                className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
              >
                Effacer le brouillon
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={categorie}
              onChange={(e) => {
                const next = e.target.value as CategorieEpreuve;
                setCategorie(next);
                if (next === "jeudi" && !editingId) {
                  setDateEpreuve(prochainJeudiIsoParis());
                }
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="jeudi">Tournoi du Jeudi</option>
              <option value="secondaire">La Gachette</option>
              <option value="interclub">Tournoi Interclub</option>
            </select>
            <input
              type="text"
              placeholder="Titre (ex: Jeudi 17 déc. / Manche 2)"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              required
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              value={dateEpreuve}
              onChange={(e) => setDateEpreuve(e.target.value)}
              required
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-300">
              Classement rapide (1 ligne par joueur :{" "}
              <code>Pseudo;{categorie === "secondaire" ? "Jetons" : "Points"}</code>)
            </label>
            <textarea
              rows={5}
              value={texteClassement}
              onChange={(e) => setTexteClassement(e.target.value)}
              placeholder={
                categorie === "secondaire"
                  ? "Narco;+20000\nBrendon;0"
                  : "Gollum;120\nFrodon;95"
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>

          {apercuClassement.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <p className="mb-2 text-[11px] font-semibold text-cyan-300">
                Aperçu avant enregistrement : {apercuClassement.length} ligne(s)
              </p>
              <div className="max-h-36 space-y-1 overflow-y-auto text-xs">
                {apercuClassement.slice(0, 8).map((l) => (
                  <div
                    key={`${l.rang}-${l.pseudo}`}
                    className="flex justify-between text-slate-200"
                  >
                    <span>
                      #{l.rang} {l.pseudo}
                    </span>
                    <span className="font-mono text-amber-300">
                      {categorie === "secondaire" ? l.jetons ?? 0 : l.points ?? 0}
                    </span>
                  </div>
                ))}
                {apercuClassement.length > 8 && (
                  <p className="text-[11px] text-slate-400">
                    +{apercuClassement.length - 8} autre(s) ligne(s)…
                  </p>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] text-slate-300">
              Fichier ou photo du tableau (optionnel)
            </label>
            <input
              type="file"
              onChange={(e) => setFichier(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-300"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50 sm:w-auto"
          >
            {saving
              ? "Enregistrement..."
              : editingId
              ? "Mettre à jour l'épreuve"
              : "Enregistrer l'épreuve"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Chargement des classements...</p>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => {
            const listeCat = epreuves.filter((ep) => ep.categorie === cat.id);
            const activeId = selectionId[cat.id] || listeCat[0]?.id || "";
            const activeEpreuve = listeCat.find((ep) => ep.id === activeId);
            const isOpen = ouvert === cat.id;

            return (
              <div
                key={cat.id}
                className="overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#0A1622]/90"
              >
                <button
                  type="button"
                  onClick={() => setOuvert(isOpen ? null : cat.id)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-800/40"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{cat.label}</p>
                    <p className="text-[11px] text-slate-400">{cat.sousTitre}</p>
                  </div>
                  <span className="text-xs font-bold text-cyan-300">
                    {isOpen ? "▲" : "▼"}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-3 border-t border-slate-800 p-4">
                    {listeCat.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Aucune épreuve enregistrée pour le moment.
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <select
                            value={activeId}
                            onChange={(e) =>
                              setSelectionId((prev) => ({
                                ...prev,
                                [cat.id]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                          >
                            {listeCat.map((ep) => (
                              <option key={ep.id} value={ep.id}>
                                {ep.titre} ({ep.date_epreuve})
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-wrap items-center gap-2">
                            {activeEpreuve?.fichier_url && (
                              <a
                                href={activeEpreuve.fichier_url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg border border-cyan-500/50 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/10"
                              >
                                Télécharger {activeEpreuve.fichier_nom || "le fichier"}
                              </a>
                            )}
                            {isBureau && activeEpreuve && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => ouvrirModification(activeEpreuve)}
                                  className="rounded-lg border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/10"
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  onClick={() => supprimerEpreuve(activeEpreuve.id)}
                                  className="rounded-lg border border-rose-500/50 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
                                >
                                  Supprimer
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {activeEpreuve && activeEpreuve.classement?.length > 0 && (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-800 text-slate-400">
                                  <th className="py-2 pr-2">#</th>
                                  <th className="py-2 pr-2">Joueur</th>
                                  <th className="py-2 text-right">
                                    {cat.id === "secondaire" ? "Jetons" : "Points"}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeEpreuve.classement.map((ligne, i) => (
                                  <tr
                                    key={`${ligne.pseudo}-${i}`}
                                    className="border-b border-slate-800/50 text-slate-200"
                                  >
                                    <td className="py-1.5 pr-2 font-bold text-amber-300">
                                      {ligne.rang || i + 1}
                                    </td>
                                    <td className="py-1.5 pr-2">{ligne.pseudo}</td>
                                    <td
                                      className={`py-1.5 text-right font-semibold ${
                                        cat.id === "secondaire"
                                          ? (ligne.jetons ?? 0) >= 0
                                            ? "text-emerald-400"
                                            : "text-rose-400"
                                          : "text-cyan-300"
                                      }`}
                                    >
                                      {cat.id === "secondaire"
                                        ? `${(ligne.jetons ?? 0) > 0 ? "+" : ""}${
                                            ligne.jetons ?? 0
                                          }`
                                        : ligne.points ?? 0}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </>
                    )}

                    {cat.id === "secondaire" && (
                      <div className="mt-2 space-y-3 rounded-2xl border border-slate-800 bg-[#0B121B] p-4">
                        <div>
                          <p className="text-sm font-bold text-amber-300">
                            Classement La Gachette (saison en cours)
                          </p>
                          <p className="text-xs text-slate-400">
                            Stack restant • Résultat net cumulé • Manches jouées
                          </p>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-400">
                                <th className="py-2 pr-2">#</th>
                                <th className="py-2 pr-2">Joueur</th>
                                <th className="py-2 pr-2 text-center">Manches</th>
                                <th className="py-2 pr-2 text-right">Net</th>
                                <th className="py-2 pr-2 text-right">Stack</th>
                                <th className="py-2 text-right">Statut</th>
                              </tr>
                            </thead>
                            <tbody>
                              {classementGachette.map((ligne) => (
                                <tr
                                  key={ligne.joueur}
                                  className="border-b border-slate-800/50 text-slate-200"
                                >
                                  <td className="py-1.5 pr-2 font-bold text-amber-400">
                                    #{ligne.rang}
                                  </td>
                                  <td className="py-1.5 pr-2 font-semibold text-slate-100">
                                    {ligne.joueur}
                                  </td>
                                  <td className="py-1.5 pr-2 text-center text-slate-300">
                                    {ligne.manches}
                                  </td>
                                  <td
                                    className={`py-1.5 pr-2 text-right font-mono ${
                                      ligne.resultatCumule > 0
                                        ? "text-emerald-400"
                                        : ligne.resultatCumule < 0
                                        ? "text-rose-400"
                                        : "text-slate-400"
                                    }`}
                                  >
                                    {ligne.resultatCumule > 0 ? "+" : ""}
                                    {ligne.resultatCumule.toLocaleString("fr-FR")}
                                  </td>
                                  <td className="py-1.5 pr-2 text-right font-mono text-cyan-300">
                                    {ligne.stackRestant.toLocaleString("fr-FR")}
                                  </td>
                                  <td className="py-1.5 text-right">
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                        ligne.statut === "Actif"
                                          ? "bg-emerald-500/20 text-emerald-300"
                                          : ligne.statut === "Éliminé"
                                          ? "bg-rose-500/20 text-rose-300"
                                          : "bg-slate-700/70 text-slate-300"
                                      }`}
                                    >
                                      {ligne.statut}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {cat.id === "jeudi" && (
                      <div className="mt-4 space-y-3 rounded-2xl border border-slate-800 bg-[#0B121B] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-amber-300">
                              Championnat du Jeudi — Trêve de Noël (au 17/12/2026)
                            </p>
                            <p className="text-xs text-slate-400">
                              Base + bonus podium (+3/+2/+1) + bounty (+2)
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                ["general", "Général"],
                                ["sept", "Sept."],
                                ["oct", "Oct."],
                                ["nov", "Nov."],
                                ["dec", "Déc."],
                              ] as const
                            ).map(([key, label]) => (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setPeriodeJeudi(key)}
                                className={
                                  periodeJeudi === key
                                    ? "rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950"
                                    : "rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300"
                                }
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {classementJeudiFiltre.map((joueur, idx) => {
                            const pts =
                              periodeJeudi === "general"
                                ? joueur.totalGeneral
                                : joueur[periodeJeudi];
                            return (
                              <div
                                key={joueur.pseudo}
                                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111A24] px-3.5 py-2 text-sm"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="w-7 font-bold text-amber-400">
                                    #{idx + 1}
                                  </span>
                                  <span className="font-semibold text-slate-100">
                                    {joueur.pseudo}
                                  </span>
                                  {joueur.statutConfirmation === "a_confirmer" && (
                                    <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] text-amber-200">
                                      à confirmer
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono text-xs text-cyan-300">
                                  {pts} pts
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {cat.id === "interclub" && (
                      <div className="mt-4 space-y-3 rounded-2xl border border-slate-800 bg-[#0B121B] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-amber-300">
                              {INTERCLUB_ETAPES_INFO[etapeInterclub].titre}
                            </p>
                            <p className="text-xs text-slate-400">
                              Classement informatif — pseudos/noms OPC surlignés
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setEtapeInterclub(1)}
                              className={
                                etapeInterclub === 1
                                  ? "rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                                  : "rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                              }
                            >
                              Étape 1
                            </button>
                            <button
                              type="button"
                              onClick={() => setEtapeInterclub(2)}
                              className={
                                etapeInterclub === 2
                                  ? "rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                                  : "rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                              }
                            >
                              Étape 2
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {INTERCLUB_ETAPES_INFO[etapeInterclub].lignes.map((ligne) => {
                            const estOpc = estJoueurOpc(ligne.joueur, pseudosOpc);
                            return (
                              <div
                                key={`${etapeInterclub}-${ligne.position}-${ligne.joueur}`}
                                className={
                                  estOpc
                                    ? "flex items-center justify-between rounded-xl border border-amber-400/70 bg-amber-500/15 px-3.5 py-2 text-sm"
                                    : "flex items-center justify-between rounded-xl border border-slate-800 bg-[#111A24] px-3.5 py-2 text-sm"
                                }
                              >
                                <div className="flex items-center gap-3">
                                  <span className="w-7 font-bold text-amber-400">
                                    #{ligne.position}
                                  </span>
                                  <span
                                    className={
                                      estOpc
                                        ? "font-semibold text-amber-200"
                                        : "text-slate-100"
                                    }
                                  >
                                    {ligne.joueur}
                                  </span>
                                  {estOpc && (
                                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                                      OPC
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono text-xs text-cyan-300">
                                  {ligne.gain.toFixed(2)}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-4 space-y-3 rounded-lg border border-slate-700/70 bg-slate-900/60 p-4 text-sm text-slate-200">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-semibold text-amber-300">
                              Calendrier Interclub {REGLES_INTERCLUB_2026_27.saison}
                            </h4>
                            <span className="text-xs text-slate-400">
                              {CLUBS_INTERCLUB_2026_27.join(" • ")}
                            </span>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            {CALENDRIER_INTERCLUB_2026_27.map((etape) => (
                              <div
                                key={etape.etape}
                                className="rounded border border-slate-800 bg-slate-950/60 p-2.5"
                              >
                                <div className="font-medium text-white">
                                  {etape.titre}
                                </div>
                                <div className="text-xs text-slate-300">
                                  {etape.dateLibelle}
                                </div>
                                <div className="text-xs text-cyan-300">
                                  Club hôte : {etape.clubHoteNom} ({etape.clubHoteCode})
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1 border-t border-slate-800 pt-2 text-xs text-slate-300">
                            <p>{REGLES_INTERCLUB_2026_27.principe}</p>
                            <p>
                              Max/étape : {REGLES_INTERCLUB_2026_27.joueursMaxParEtape}{" "}
                              joueurs • Retenus/club :{" "}
                              {REGLES_INTERCLUB_2026_27.joueursRetenusClub} • Formule :{" "}
                              <code className="text-amber-200">
                                {REGLES_INTERCLUB_2026_27.formulePointsIndividuels}
                              </code>
                            </p>
                            <p>{REGLES_INTERCLUB_2026_27.pointsKo.auDela}</p>
                            <p>{REGLES_INTERCLUB_2026_27.tableFinaleIndividuelle}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
