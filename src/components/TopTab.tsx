import { useEffect, useMemo, useState } from "react";
import { MEMBRES_INIT, type Membre } from "../data/clubData";
import { supabase } from "../lib/supabase";
import { prochainJeudiIsoParis } from "../lib/jeudiLive";

interface TopTabProps {
  isBureau: boolean;
  pointsSoireeJeudi?: Record<string, number>;
  moisSoireeJeudi?: "sept" | "oct" | "nov" | "dec";
}

type SousOnglet = "jeudi" | "gachette" | "interclub";
type PeriodeJeudi = "general" | "sept" | "oct" | "nov" | "dec";
type StatutBrouillon = "brouillon" | "publie";

interface LigneSaisie {
  rang: number;
  pseudo: string;
  points: number;
  statut: "valide" | "a_confirmer";
}

interface EpreuveResultatDb {
  id: string;
  epreuve_type: SousOnglet;
  epreuve_label: string;
  date_epreuve: string;
  statut: StatutBrouillon;
  lignes: LigneSaisie[];
  updated_at: string;
}

function stylePodium(index: number): string {
  if (index === 0) return "border-amber-400/60 bg-amber-400/10 shadow-sm shadow-amber-500/10";
  if (index === 1) return "border-slate-300/45 bg-slate-300/10";
  if (index === 2) return "border-orange-500/45 bg-orange-500/10";
  return "border-slate-800/80 bg-[#0B121A]/85";
}

function couleurRangPodium(index: number): string {
  if (index === 0) return "text-amber-300";
  if (index === 1) return "text-slate-200";
  if (index === 2) return "text-orange-300";
  return "text-slate-400";
}

function formaterDateCourteParis(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
}

function HorlogeOpc() {
  const [maintenant, setMaintenant] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setMaintenant(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const heureParis = useMemo(
    () =>
      new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(maintenant),
    [maintenant],
  );

  const dateParis = useMemo(
    () =>
      new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        weekday: "short",
        day: "2-digit",
        month: "short",
      }).format(maintenant),
    [maintenant],
  );

  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-[#0B121A]/85 px-2.5 py-1 text-[11px] text-cyan-200 backdrop-blur-md">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      <span className="font-semibold capitalize">{dateParis}</span>
      <span className="font-mono font-bold text-white">{heureParis}</span>
      <span className="text-[10px] text-slate-400">FR</span>
    </div>
  );
}

function lignesDepuisMembres(type: SousOnglet, membres: Membre[]): LigneSaisie[] {
  return [...membres]
    .map((m) => ({
      pseudo: m.pseudo,
      points:
        type === "jeudi"
          ? m.pointsRegulier
          : type === "gachette"
          ? m.jetonsSecondaire
          : m.pointsInterclub,
      statut: (m.statut === "actif" || m.statut === "membre_honneur" ? "valide" : "a_confirmer") as
        | "valide"
        | "a_confirmer",
    }))
    .sort((a, b) => b.points - a.points)
    .map((l, i) => ({ rang: i + 1, ...l }));
}

export function TopTab({
  isBureau,
  pointsSoireeJeudi = {},
  moisSoireeJeudi = "dec",
}: TopTabProps) {
  const [sousOnglet, setSousOnglet] = useState<SousOnglet>("jeudi");
  const [periodeJeudi, setPeriodeJeudi] = useState<PeriodeJeudi>("general");
  const [afficherRefs, setAfficherRefs] = useState(true);

  const [dateEpreuve, setDateEpreuve] = useState<string>(() => prochainJeudiIsoParis());
  const [epreuveLabel, setEpreuveLabel] = useState<string>("Championnat Régulier (Jeudi soir)");
  const [lignesSaisie, setLignesSaisie] = useState<LigneSaisie[]>(() =>
    lignesDepuisMembres("jeudi", MEMBRES_INIT),
  );
  const [statutCourant, setStatutCourant] = useState<StatutBrouillon>("brouillon");
  const [historique, setHistorique] = useState<EpreuveResultatDb[]>([]);
  const [chargement, setChargement] = useState(false);
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modeEditionBureau, setModeEditionBureau] = useState(false);
  const [apercuAvantPublier, setApercuAvantPublier] = useState(false);

  const chargerHistorique = async () => {
    setChargement(true);
    const { data, error } = await supabase
      .from("epreuves_resultats")
      .select("id, epreuve_type, epreuve_label, date_epreuve, statut, lignes, updated_at")
      .order("date_epreuve", { ascending: false })
      .limit(20);

    setChargement(false);
    if (error) {
      setFeedback(`Historique Supabase indisponible (${error.message}). Affichage des données club.`);
      return;
    }
    setHistorique((data as EpreuveResultatDb[]) ?? []);
  };

  useEffect(() => {
    chargerHistorique();
  }, []);

  const handleChangerSousOnglet = (next: SousOnglet) => {
    setSousOnglet(next);
    setApercuAvantPublier(false);
    if (next === "jeudi") setEpreuveLabel("Championnat Régulier (Jeudi soir)");
    if (next === "gachette") setEpreuveLabel("Championnat Secondaire (Jetons)");
    if (next === "interclub") setEpreuveLabel("Interclub");
    setLignesSaisie(lignesDepuisMembres(next, MEMBRES_INIT));
    setStatutCourant("brouillon");
  };

  const handleChangerDateJeudi = () => {
    const iso = prochainJeudiIsoParis();
    setDateEpreuve(iso);
    setFeedback(`Date calée sur le prochain jeudi (FR) : ${formaterDateCourteParis(iso)}`);
  };

  const ajouterLigne = () => {
    setLignesSaisie((prev) => [
      ...prev,
      { rang: prev.length + 1, pseudo: "", points: 0, statut: "a_confirmer" },
    ]);
  };

  const modifierLigne = (index: number, champ: keyof LigneSaisie, valeur: string | number) => {
    setLignesSaisie((prev) =>
      prev.map((ligne, i) => {
        if (i !== index) return ligne;
        if (champ === "points" || champ === "rang") {
          return { ...ligne, [champ]: Number(valeur) || 0 };
        }
        return { ...ligne, [champ]: valeur };
      }),
    );
  };

  const supprimerLigne = (index: number) => {
    setLignesSaisie((prev) =>
      prev.filter((_, i) => i !== index).map((ligne, i) => ({ ...ligne, rang: i + 1 })),
    );
  };

  const enregistrerEpreuve = async (statutCible: StatutBrouillon) => {
    if (!isBureau) return;
    const lignesPropres = lignesSaisie
      .filter((l) => l.pseudo.trim().length > 0)
      .map((l, i) => ({
        rang: l.rang || i + 1,
        pseudo: l.pseudo.trim(),
        points: Number(l.points) || 0,
        statut: l.statut,
      }));

    if (lignesPropres.length === 0) {
      setFeedback("Ajoute au moins une ligne joueur avant d'enregistrer.");
      return;
    }

    setSauvegardeEnCours(true);
    setFeedback(null);

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? null;

    const payload = {
      epreuve_type: sousOnglet,
      epreuve_label: epreuveLabel.trim() || sousOnglet,
      date_epreuve: dateEpreuve,
      statut: statutCible,
      lignes: lignesPropres,
      created_by: userId,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("epreuves_resultats")
      .upsert(payload, { onConflict: "epreuve_type,date_epreuve" });

    setSauvegardeEnCours(false);

    if (error) {
      setFeedback(`Erreur sauvegarde : ${error.message}`);
      return;
    }

    setStatutCourant(statutCible);
    setApercuAvantPublier(false);
    if (statutCible === "publie") setModeEditionBureau(false);
    setFeedback(
      statutCible === "brouillon"
        ? "Brouillon enregistré dans Supabase."
        : "Résultats publiés pour les membres !",
    );
    await chargerHistorique();
  };

  const chargerDansFormulaire = (item: EpreuveResultatDb) => {
    setSousOnglet(item.epreuve_type);
    setEpreuveLabel(item.epreuve_label);
    setDateEpreuve(item.date_epreuve);
    setStatutCourant(item.statut);
    setLignesSaisie(Array.isArray(item.lignes) ? item.lignes : []);
    setModeEditionBureau(true);
    setApercuAvantPublier(false);
    setFeedback(`Épreuve du ${formaterDateCourteParis(item.date_epreuve)} chargée.`);
  };

const classementJeudi = useMemo(() => {
    const base = MEMBRES_INIT.map((m) => {
      const bonus = pointsSoireeJeudi[m.pseudo] ?? 0;
      const ptsMois =
        periodeJeudi === "sept"
          ? (m.pointsSept ?? 0) + (moisSoireeJeudi === "sept" ? bonus : 0)
          : periodeJeudi === "oct"
          ? (m.pointsOct ?? 0) + (moisSoireeJeudi === "oct" ? bonus : 0)
          : periodeJeudi === "nov"
          ? (m.pointsNov ?? 0) + (moisSoireeJeudi === "nov" ? bonus : 0)
          : periodeJeudi === "dec"
          ? (m.pointsDec ?? 0) + (moisSoireeJeudi === "dec" ? bonus : 0)
          : m.pointsRegulier + bonus;

      return {
        id: m.id,
        pseudo: m.pseudo,
        bonus,
        points: ptsMois,
        statut: m.statut,
      };
    });

    Object.entries(pointsSoireeJeudi).forEach(([pseudo, bonus]) => {
      if (!bonus) return;
      if (!base.some((j) => j.pseudo === pseudo)) {
        base.push({
          id: `live-${pseudo}`,
          pseudo,
          bonus,
          points: bonus,
          statut: "actif",
        });
      }
    });

    return base.sort((a, b) => b.points - a.points);
  }, [pointsSoireeJeudi, moisSoireeJeudi, periodeJeudi]);

    Object.entries(pointsSoireeJeudi).forEach(([pseudo, bonus]) => {
      if (!bonus) return;
      if (!base.some((j) => j.pseudo === pseudo)) {
        base.push({
          id: `live-${pseudo}`,
          pseudo,
          bonus,
          points: bonus,
          statut: "actif",
        });
      }
    });

    return base.sort((a, b) => b.points - a.points);
  }, [pointsSoireeJeudi, periodeJeudi]);

  const classementGachette = useMemo(
    () => [...MEMBRES_INIT].sort((a, b) => b.jetonsSecondaire - a.jetonsSecondaire),
    [],
  );

  const classementInterclub = useMemo(
    () => [...MEMBRES_INIT].sort((a, b) => b.pointsInterclub - a.pointsInterclub),
    [],
  );

  const epreuvesPubliees = useMemo(
    () => historique.filter((h) => h.statut === "publie" && h.epreuve_type === sousOnglet),
    [historique, sousOnglet],
  );

  const brouillonsBureau = useMemo(
    () => historique.filter((h) => h.statut === "brouillon"),
    [historique],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-extrabold text-white">Classements & Résultats</h2>
          <HorlogeOpc />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setAfficherRefs((v) => !v)}
            className="rounded-xl border border-cyan-400/35 bg-[#0B121A]/85 px-3 py-1.5 text-xs font-bold text-cyan-200 transition active:scale-[0.98]"
          >
            {afficherRefs ? "Masquer réf. adhérents" : "Réf. adhérents"}
          </button>

          {isBureau && (
            <button
              type="button"
              onClick={() => {
                setModeEditionBureau((prev) => !prev);
                setApercuAvantPublier(false);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-[0.98] ${
                modeEditionBureau
                  ? "border border-slate-600 bg-slate-800/90 text-slate-200 hover:bg-slate-700"
                  : "bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 hover:bg-amber-300"
              }`}
            >
              {modeEditionBureau ? "Fermer la saisie" : "Saisir / Modifier résultats"}
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {[
          ["jeudi", "Jeudi"],
          ["gachette", "La Gachette"],
          ["interclub", "Interclub"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => handleChangerSousOnglet(key as SousOnglet)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
              sousOnglet === key
                ? "bg-cyan-400 text-slate-950 shadow-sm shadow-cyan-500/25"
                : "border border-slate-700/60 bg-[#0B121A]/80 text-slate-300 backdrop-blur-md hover:bg-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200 backdrop-blur-md">
          {feedback}
        </div>
      )}

      {sousOnglet === "jeudi" && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              ["general", "Général"],
              ["sept", "Sept."],
              ["oct", "Oct."],
              ["nov", "Nov."],
              ["dec", "Déc."],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriodeJeudi(key as PeriodeJeudi)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition active:scale-[0.98] ${
                  periodeJeudi === key
                    ? "bg-amber-400 text-slate-950 shadow-sm shadow-amber-500/20"
                    : "border border-slate-700/70 bg-[#0B121A]/80 text-slate-300 backdrop-blur-md"
                }`}
              >
                {label}
                {key === moisSoireeJeudi ? " (live)" : ""}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-3 shadow-lg shadow-black/40 backdrop-blur-md">
            {classementJeudi.map((joueur, idx) => (
              <div
                key={joueur.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${stylePodium(idx)}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-6 font-extrabold ${couleurRangPodium(idx)}`}>#{idx + 1}</span>
                  <span className="font-bold text-white">{joueur.pseudo}</span>
                  {joueur.bonus > 0 && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                      +{joueur.bonus} live
                    </span>
                  )}
                </div>
                <span className="font-mono text-sm font-extrabold text-cyan-300">
                  {joueur.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {sousOnglet === "gachette" && (
        <div className="space-y-1.5 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-3 shadow-lg shadow-black/40 backdrop-blur-md">
          {classementGachette.map((m, idx) => (
            <div
              key={m.id}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${stylePodium(idx)}`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`w-6 font-extrabold ${couleurRangPodium(idx)}`}>#{idx + 1}</span>
                <span className="font-bold text-white">{m.pseudo}</span>
              </div>
              <span className="font-mono text-sm font-extrabold text-cyan-300">
                {m.jetonsSecondaire.toLocaleString("fr-FR")} jetons
              </span>
            </div>
          ))}
        </div>
      )}

      {sousOnglet === "interclub" && (
        <div className="space-y-1.5 rounded-2xl border border-slate-700/60 bg-[#0B121A]/80 p-3 shadow-lg shadow-black/40 backdrop-blur-md">
          {classementInterclub.map((m, idx) => (
            <div
              key={m.id}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${stylePodium(idx)}`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`w-6 font-extrabold ${couleurRangPodium(idx)}`}>#{idx + 1}</span>
                <span className="font-bold text-white">{m.pseudo}</span>
              </div>
              <span className="font-mono text-sm font-extrabold text-emerald-300">
                {m.pointsInterclub} pts
              </span>
            </div>
          ))}
        </div>
      )}

      {afficherRefs && (
        <div className="space-y-2 rounded-2xl border border-cyan-500/25 bg-[#0B121A]/80 p-4 shadow-lg shadow-black/40 backdrop-blur-md">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-cyan-300">
            Références adhérents (clubData)
          </h3>
          <div className="space-y-1.5">
            {MEMBRES_INIT.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#070D14]/85 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{m.pseudo}</span>{" "}
                  <span className="text-slate-400">
                    ({m.id} • {m.prenom} {m.nom})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">{m.role}</span>
                  <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-cyan-300">{m.statut}</span>
                  <span
                    className={`rounded px-2 py-0.5 ${
                      m.assoConnectOk
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    AssoConnect {m.assoConnectOk ? "OK" : "Non"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {epreuvesPubliees.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-[#0B121A]/80 p-4 shadow-lg shadow-black/40 backdrop-blur-md">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
            Épreuves publiées
          </h3>
          {epreuvesPubliees.map((ep) => (
            <div
              key={ep.id}
              className="space-y-1.5 rounded-xl border border-slate-800/80 bg-[#070D14]/80 p-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">
                  {ep.epreuve_label} — {formaterDateCourteParis(ep.date_epreuve)}
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Publié
                </span>
              </div>
              <div className="space-y-1">
                {ep.lignes.map((l, i) => (
                  <div key={`${l.pseudo}-${i}`} className="flex justify-between text-slate-300">
                    <span>
                      #{l.rang} {l.pseudo}
                    </span>
                    <span className="font-mono text-cyan-300">{l.points} pts</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {isBureau && modeEditionBureau && (
        <div className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#0B121A]/85 p-4 shadow-xl shadow-black/50 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-amber-300">
              Saisie Bureau (Brouillon / Publication)
            </h3>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
              État : {statutCourant}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-300">
              <span>Titre de l’épreuve</span>
              <input
                value={epreuveLabel}
                onChange={(e) => setEpreuveLabel(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm text-white"
              />
            </label>
            <div className="space-y-1 text-xs text-slate-300">
              <span>Date (fuseau Europe/Paris)</span>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={dateEpreuve}
                  onChange={(e) => setDateEpreuve(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#070D14] px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={handleChangerDateJeudi}
                  className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2.5 text-[11px] font-bold text-cyan-200 transition active:scale-[0.98] hover:bg-cyan-500/25"
                >
                  Date du jeudi
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {lignesSaisie.map((ligne, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5">
                <input
                  type="number"
                  value={ligne.rang}
                  onChange={(e) => modifierLigne(idx, "rang", e.target.value)}
                  className="col-span-2 rounded-lg border border-slate-700 bg-[#070D14] px-2 py-1.5 text-xs text-white"
                  placeholder="#"
                />
                <input
                  value={ligne.pseudo}
                  onChange={(e) => modifierLigne(idx, "pseudo", e.target.value)}
                  className="col-span-6 rounded-lg border border-slate-700 bg-[#070D14] px-2.5 py-1.5 text-xs text-white"
                  placeholder="Pseudo joueur"
                />
                <input
                  type="number"
                  value={ligne.points}
                  onChange={(e) => modifierLigne(idx, "points", e.target.value)}
                  className="col-span-3 rounded-lg border border-slate-700 bg-[#070D14] px-2 py-1.5 text-xs text-white"
                  placeholder="Pts"
                />
                <button
                  type="button"
                  onClick={() => supprimerLigne(idx)}
                  className="col-span-1 rounded-lg bg-rose-600/80 text-xs font-bold text-white transition active:scale-[0.98] hover:bg-rose-600"
                  title="Supprimer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={ajouterLigne}
            className="w-full rounded-xl border border-dashed border-slate-600 py-2 text-xs font-bold text-slate-300 transition active:scale-[0.98] hover:border-cyan-400 hover:text-cyan-200"
          >
            + Ajouter une ligne
          </button>

          {apercuAvantPublier ? (
            <div className="space-y-2 rounded-xl border border-amber-400/50 bg-[#070D14] p-3 text-xs">
              <p className="font-bold text-amber-300">
                Aperçu avant publication ({formaterDateCourteParis(dateEpreuve)})
              </p>
              {lignesSaisie
                .filter((l) => l.pseudo.trim())
                .map((l, i) => (
                  <div key={i} className="flex justify-between text-slate-200">
                    <span>
                      #{l.rang} {l.pseudo}
                    </span>
                    <span className="font-mono text-cyan-300">{l.points} pts</span>
                  </div>
                ))}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  disabled={sauvegardeEnCours}
                  onClick={() => enregistrerEpreuve("publie")}
                  className="flex-1 rounded-xl bg-emerald-500 py-2 text-xs font-extrabold text-slate-950 transition active:scale-[0.98] hover:bg-emerald-400 disabled:opacity-60"
                >
                  {sauvegardeEnCours ? "Publication..." : "Confirmer la publication"}
                </button>
                <button
                  type="button"
                  onClick={() => setApercuAvantPublier(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 transition active:scale-[0.98]"
                >
                  Retour
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={sauvegardeEnCours}
                onClick={() => enregistrerEpreuve("brouillon")}
                className="flex-1 rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-2.5 text-xs font-extrabold text-cyan-200 transition active:scale-[0.98] hover:bg-cyan-500/25 disabled:opacity-60"
              >
                {sauvegardeEnCours ? "Enregistrement..." : "Enregistrer en brouillon"}
              </button>
              <button
                type="button"
                onClick={() => setApercuAvantPublier(true)}
                className="flex-1 rounded-xl bg-amber-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-md shadow-amber-500/20 transition active:scale-[0.98] hover:bg-amber-300"
              >
                Aperçu & Publier
              </button>
            </div>
          )}

          {brouillonsBureau.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-800 pt-3">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Brouillons enregistrés ({chargement ? "..." : brouillonsBureau.length})
              </p>
              {brouillonsBureau.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#070D14] px-3 py-2 text-xs"
                >
                  <span>
                    {b.epreuve_label} — {formaterDateCourteParis(b.date_epreuve)}
                  </span>
                  <button
                    type="button"
                    onClick={() => chargerDansFormulaire(b)}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-cyan-300 transition active:scale-[0.98] hover:bg-slate-700"
                  >
                    Reprendre
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
