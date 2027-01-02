import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  CAPITAL_INITIAL_GACHETTE,
  calculerCaveAutoriseeGachette,
} from "../lib/gachetteSync";
import { normaliserPseudoCanonique } from "../lib/sanctionsSync";

interface TopTabProps {
  isBureau: boolean;
  pointsSoireeJeudi?: Record<string, number>;
  moisSoireeJeudi?: string;
  modeVue?: "championnat" | "gachette";
}

type PeriodeClassement = "general" | "sept" | "oct" | "nov" | "dec" | "janv";

interface JoueurClassement {
  id: string;
  pseudo: string;
  source: "jeudi" | "gachette" | "profils";
  pointsGeneral: number;
  pointsSept: number;
  pointsOct: number;
  pointsNov: number;
  pointsDec: number;
  pointsJanv: number;
  jetonsGachette: number;
  nbManchesGachette: number;
}

const PERIODES: { key: PeriodeClassement; label: string }[] = [
  { key: "general", label: "Général" },
  { key: "sept", label: "Sept." },
  { key: "oct", label: "Oct." },
  { key: "nov", label: "Nov." },
  { key: "dec", label: "Déc." },
  { key: "janv", label: "Janv. (live)" },
];

const PSEUDOS_EXCLUS = new Set(["brendon", "taspas1as"]);

const STYLE_PODIUM_CHAMPIONNAT: Record<
  number,
  { ligne: string; rang: string; pseudo: string; points: string }
> = {
  0: {
    ligne:
      "border-amber-200/80 bg-gradient-to-r from-[#8A5A00]/95 via-[#D49B1A]/90 to-[#6E4400]/95 shadow-[0_14px_30px_-8px_rgba(245,158,11,0.55)] ring-1 ring-inset ring-amber-100/40",
    rang: "text-amber-100 drop-shadow",
    pseudo: "font-black text-white drop-shadow",
    points: "text-amber-100 drop-shadow",
  },
  1: {
    ligne:
      "border-slate-200/80 bg-gradient-to-r from-[#475569]/95 via-[#94A3B8]/88 to-[#334155]/95 shadow-[0_12px_26px_-8px_rgba(148,163,184,0.45)] ring-1 ring-inset ring-white/40",
    rang: "text-white drop-shadow",
    pseudo: "font-black text-white drop-shadow",
    points: "text-slate-100 drop-shadow",
  },
  2: {
    ligne:
      "border-orange-300/75 bg-gradient-to-r from-[#6B2D14]/95 via-[#B4532A]/90 to-[#4A1E0D]/95 shadow-[0_12px_26px_-8px_rgba(194,104,58,0.45)] ring-1 ring-inset ring-orange-200/35",
    rang: "text-orange-100 drop-shadow",
    pseudo: "font-black text-white drop-shadow",
    points: "text-orange-100 drop-shadow",
  },
};

function normaliserCle(valeur: string): string {
  const canon = normaliserPseudoCanonique(valeur)
    .toLowerCase()
    .replace(/[._\s-]/g, "")
    .trim();
  if (canon === "yann" || canon === "yajariggs") return "yajariggs";
  return canon;
}

function formaterPseudoAffichage(pseudo: string): string {
  const cle = normaliserCle(pseudo);
  if (cle === "yajariggs") return "Yaja_Riggs";
  return pseudo.trim();
}

function estPseudoExclu(pseudo: string): boolean {
  const cle = normaliserCle(pseudo);
  return !cle || PSEUDOS_EXCLUS.has(cle);
}

function toNombre(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "" && Number.isFinite(Number(val))) {
    return Number(val);
  }
  return 0;
}

function colonnePeriode(periode: PeriodeClassement): string {
  switch (periode) {
    case "sept":
      return "points_sept";
    case "oct":
      return "points_oct";
    case "nov":
      return "points_nov";
    case "dec":
      return "points_dec";
    case "janv":
      return "points_janv";
    default:
      return "points_general";
  }
}

function normaliserMoisSoiree(mois: string): PeriodeClassement {
  if (mois === "sept" || mois === "oct" || mois === "nov" || mois === "dec" || mois === "janv") {
    return mois;
  }
  return "janv";
}

export function TopTab({
  isBureau,
  pointsSoireeJeudi = {},
  moisSoireeJeudi = "janv",
  modeVue = "championnat",
}: TopTabProps) {
  const [periode, setPeriode] = useState<PeriodeClassement>("general");
  const [joueurs, setJoueurs] = useState<JoueurClassement[]>([]);
  const [chargement, setChargement] = useState(true);

  const [panneauOuvert, setPanneauOuvert] = useState(false);
  const [pseudoSaisie, setPseudoSaisie] = useState("");
  const [valeurSaisie, setValeurSaisie] = useState("10");
  const [modeValeur, setModeValeur] = useState<"delta" | "definir">("delta");
  const [message, setMessage] = useState<string | null>(null);

  const moisSoireeNormalise = normaliserMoisSoiree(moisSoireeJeudi);

  const chargerDonnees = async () => {
    setChargement(true);
    setMessage(null);

    const [jeudiRes, gachetteRes, agendaRes, profilsRes] = await Promise.all([
      supabase.from("classement_jeudi").select("*"),
      supabase.from("gachette_classement").select("*"),
      supabase
        .from("agenda_inscriptions")
        .select("user_id, pseudo, evenement_id, statut, stack_sortie"),
      supabase.from("profils").select("*"),
    ]);

    if (modeVue === "championnat" && jeudiRes.error) {
      setMessage(`Lecture classement_jeudi impossible : ${jeudiRes.error.message}`);
    }
    if (modeVue === "gachette" && gachetteRes.error) {
      setMessage(`Lecture gachette_classement impossible : ${gachetteRes.error.message}`);
    }

    const jeudiRows = Array.isArray(jeudiRes.data) ? jeudiRes.data : [];
    const gachetteRows = Array.isArray(gachetteRes.data) ? gachetteRes.data : [];
    const profilsRows = Array.isArray(profilsRes.data) ? profilsRes.data : [];

    const mapGachette = new Map<string, { pseudo: string; jetons: number; manches: number }>();
    for (const row of gachetteRows) {
      const r = row as Record<string, unknown>;
      const rawPseudo = String(r.pseudo ?? "");
      if (estPseudoExclu(rawPseudo)) continue;
      const pseudo = formaterPseudoAffichage(normaliserPseudoCanonique(rawPseudo));
      const cle = normaliserCle(pseudo);
      const existant = mapGachette.get(cle);
      const jetons = Math.max(0, toNombre(r.jetons_restants));
      const manches = Math.max(0, toNombre(r.nb_manches));
      mapGachette.set(cle, {
        pseudo: cle === "yajariggs" ? "Yaja_Riggs" : existant?.pseudo ?? pseudo,
        jetons: Math.max(existant?.jetons ?? 0, jetons),
        manches: Math.max(existant?.manches ?? 0, manches),
      });
    }

    const agendaGachette = new Map<string, { pseudo: string; stack?: number }>();
    if (Array.isArray(agendaRes.data)) {
      for (const row of agendaRes.data) {
        const evId = String(row.evenement_id ?? "").toLowerCase();
        if (!evId.includes("gachette")) continue;
        const rawPseudo = String(row.pseudo ?? "");
        if (estPseudoExclu(rawPseudo)) continue;
        const pseudo = formaterPseudoAffichage(normaliserPseudoCanonique(rawPseudo));
        const cle = normaliserCle(pseudo);
        const stackSortie =
          typeof row.stack_sortie === "number" && Number.isFinite(row.stack_sortie)
            ? Math.max(0, row.stack_sortie)
            : undefined;
        agendaGachette.set(cle, { pseudo, stack: stackSortie });
      }
    }

    const mapJeudi = new Map<string, JoueurClassement>();
    for (const row of jeudiRows) {
      const r = row as Record<string, unknown>;
      const rawPseudo = String(r.pseudo ?? "");
      if (estPseudoExclu(rawPseudo)) continue;
      const pseudo = formaterPseudoAffichage(normaliserPseudoCanonique(rawPseudo));
      const cle = normaliserCle(pseudo);

      const ptsGen = toNombre(r.points_general);
      const ptsSept = toNombre(r.points_sept);
      const ptsOct = toNombre(r.points_oct);
      const ptsNov = toNombre(r.points_nov);
      const ptsDec = toNombre(r.points_dec);
      const ptsJanv = toNombre(r.points_janv);

      const gMatch = mapGachette.get(cle);
      const aMatch = agendaGachette.get(cle);
      const existant = mapJeudi.get(cle);

      if (!existant) {
        mapJeudi.set(cle, {
          id: `jeudi-${cle}`,
          pseudo,
          source: "jeudi",
          pointsGeneral: ptsGen,
          pointsSept: ptsSept,
          pointsOct: ptsOct,
          pointsNov: ptsNov,
          pointsDec: ptsDec,
          pointsJanv: ptsJanv,
          jetonsGachette: gMatch?.jetons ?? aMatch?.stack ?? CAPITAL_INITIAL_GACHETTE,
          nbManchesGachette: gMatch?.manches ?? (aMatch ? 1 : 0),
        });
      } else {
        existant.pseudo = cle === "yajariggs" ? "Yaja_Riggs" : existant.pseudo;
        existant.pointsGeneral = Math.max(existant.pointsGeneral, ptsGen);
        existant.pointsSept = Math.max(existant.pointsSept, ptsSept);
        existant.pointsOct = Math.max(existant.pointsOct, ptsOct);
        existant.pointsNov = Math.max(existant.pointsNov, ptsNov);
        existant.pointsDec = Math.max(existant.pointsDec, ptsDec);
        existant.pointsJanv = Math.max(existant.pointsJanv, ptsJanv);
      }
    }

    const liste: JoueurClassement[] = Array.from(mapJeudi.values());
    const clesVues = new Set<string>(mapJeudi.keys());

    for (const [cle, g] of mapGachette.entries()) {
      if (clesVues.has(cle) || estPseudoExclu(g.pseudo)) continue;
      clesVues.add(cle);
      liste.push({
        id: `gachette-${cle}`,
        pseudo: g.pseudo,
        source: "gachette",
        pointsGeneral: 0,
        pointsSept: 0,
        pointsOct: 0,
        pointsNov: 0,
        pointsDec: 0,
        pointsJanv: 0,
        jetonsGachette: g.jetons,
        nbManchesGachette: g.manches,
      });
    }

    for (const row of profilsRows) {
      const r = row as Record<string, unknown>;
      if (Boolean(r.archive_classement) || String(r.statut ?? "") === "radie") continue;
      const rawPseudo = String(
        r.pseudo ||
          r.prenom ||
          (typeof r.email === "string" ? r.email.split("@")[0] : "") ||
          "",
      );
      if (estPseudoExclu(rawPseudo)) continue;
      const pseudo = formaterPseudoAffichage(normaliserPseudoCanonique(rawPseudo));
      const cle = normaliserCle(pseudo);
      if (clesVues.has(cle)) continue;
      clesVues.add(cle);
      const aMatch = agendaGachette.get(cle);
      liste.push({
        id: `profil-${String(r.id ?? cle)}`,
        pseudo,
        source: "profils",
        pointsGeneral: toNombre(r.points_general),
        pointsSept: toNombre(r.points_sept),
        pointsOct: toNombre(r.points_oct),
        pointsNov: toNombre(r.points_nov),
        pointsDec: toNombre(r.points_dec),
        pointsJanv: toNombre(r.points_janv),
        jetonsGachette: aMatch?.stack ?? CAPITAL_INITIAL_GACHETTE,
        nbManchesGachette: aMatch ? 1 : 0,
      });
    }

    setJoueurs(liste);
    setChargement(false);
  };

  useEffect(() => {
    void chargerDonnees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeVue]);

  const pointsDeLaPeriode = (j: JoueurClassement): number => {
    const base =
      periode === "general"
        ? j.pointsGeneral
        : periode === "sept"
        ? j.pointsSept
        : periode === "oct"
        ? j.pointsOct
        : periode === "nov"
        ? j.pointsNov
        : periode === "dec"
        ? j.pointsDec
        : j.pointsJanv;
    const bonusJeudi =
      periode === moisSoireeNormalise ? toNombre(pointsSoireeJeudi[j.pseudo]) : 0;
    return base + bonusJeudi;
  };

  const classementTrie = useMemo(() => {
    const filtres = joueurs.filter((j) => !estPseudoExclu(j.pseudo));
    if (modeVue === "gachette") {
      return filtres
        .filter((j) => j.source === "gachette" || j.nbManchesGachette > 0)
        .sort((a, b) => b.jetonsGachette - a.jetonsGachette || a.pseudo.localeCompare(b.pseudo));
    }
    return [...filtres].sort(
      (a, b) => pointsDeLaPeriode(b) - pointsDeLaPeriode(a) || a.pseudo.localeCompare(b.pseudo),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joueurs, modeVue, periode, pointsSoireeJeudi, moisSoireeNormalise]);

  const validerAjoutOuAjustement = async () => {
    if (!isBureau) return;
    const pseudo = formaterPseudoAffichage(normaliserPseudoCanonique(pseudoSaisie));
    if (!pseudo || estPseudoExclu(pseudo)) {
      setMessage("Saisis ou sélectionne un pseudo valide.");
      return;
    }
    const saisieNum = Number(valeurSaisie) || 0;
    const existant = joueurs.find((j) => normaliserCle(j.pseudo) === normaliserCle(pseudo));

    if (modeVue === "gachette") {
      const base = existant ? existant.jetonsGachette : CAPITAL_INITIAL_GACHETTE;
      const nouveauStack =
        modeValeur === "definir" ? Math.max(0, saisieNum) : Math.max(0, base + saisieNum);
      const { error } = await supabase.from("gachette_classement").upsert(
        {
          pseudo: existant?.pseudo ?? pseudo,
          jetons_restants: nouveauStack,
          nb_manches: (existant?.nbManchesGachette ?? 0) + 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "pseudo" },
      );
      if (error) {
        setMessage(`Erreur La Gachette : ${error.message}`);
        return;
      }
      setMessage(`${pseudo} enregistré (${nouveauStack.toLocaleString("fr-FR")} jetons).`);
    } else {
      const col = colonnePeriode(periode);
      const base = existant ? pointsDeLaPeriode(existant) : 0;
      const nouveauTotal =
        modeValeur === "definir" ? Math.max(0, saisieNum) : Math.max(0, base + saisieNum);

      const { error } = await supabase.from("classement_jeudi").upsert(
        {
          pseudo: existant?.pseudo ?? pseudo,
          [col]: nouveauTotal,
          points_general:
            periode === "general"
              ? nouveauTotal
              : (existant?.pointsGeneral ?? 0) + (modeValeur === "delta" ? saisieNum : 0),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "pseudo" },
      );
      if (error) {
        setMessage(`Erreur : ${error.message}`);
        return;
      }
      setMessage(`${pseudo} mis à jour (${nouveauTotal} pts).`);
    }

    setPseudoSaisie("");
    setPanneauOuvert(false);
    await chargerDonnees();
  };

  return (
    <div className="space-y-3 text-xs text-sky-50">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/45 bg-gradient-to-b from-[#164A8F]/95 to-[#0C2F61]/95 p-3.5 shadow-[0_18px_36px_-10px_rgba(2,12,30,0.8)] ring-1 ring-inset ring-white/20">
        <div>
          <h2 className="text-sm font-extrabold text-amber-200 drop-shadow">
            {modeVue === "gachette" ? "Classement La Gachette" : "Classement Championnat (Jeudi)"}
          </h2>
          <p className="text-[11px] text-sky-200">
            {modeVue === "gachette"
              ? `${classementTrie.length} joueur(s) inscrit(s) ou actif(s)`
              : `${classementTrie.length} joueur(s) classé(s)`}
          </p>
        </div>

        {isBureau && (
          <button
            type="button"
            onClick={() => setPanneauOuvert((v) => !v)}
            className="rounded-xl border border-amber-100/60 bg-gradient-to-b from-[#FDE073] via-[#F5BD2C] to-[#C8890D] px-3.5 py-2 font-black text-slate-950 shadow-[0_8px_18px_-4px_rgba(245,158,11,0.55)] ring-1 ring-inset ring-white/40 transition hover:brightness-105 active:translate-y-0.5"
          >
            {panneauOuvert ? "Fermer" : "+ Joueur / Points"}
          </button>
        )}
      </div>

      {modeVue === "championnat" && (
        <div className="flex flex-wrap gap-1.5">
          {PERIODES.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriode(p.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                periode === p.key
                  ? "border border-amber-100/60 bg-gradient-to-b from-[#FDE073] to-[#D49B1A] text-slate-950 shadow-[0_8px_18px_-6px_rgba(245,158,11,0.65)] ring-1 ring-inset ring-white/40"
                  : "border border-sky-300/35 bg-gradient-to-b from-[#154586]/90 to-[#0B2A57]/90 text-sky-100 shadow-[0_8px_18px_-8px_rgba(2,12,30,0.75)] ring-1 ring-inset ring-white/15 hover:brightness-110"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-300/45 bg-emerald-950/75 px-3 py-2 text-emerald-100 shadow-md">
          {message}
        </div>
      )}

      {isBureau && panneauOuvert && (
        <div className="space-y-2.5 rounded-2xl border border-amber-300/45 bg-[#0A264E]/95 p-3.5 shadow-[0_18px_36px_-10px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/15">
          <div className="flex flex-wrap gap-2">
            <input
              list="liste-pseudos-opc"
              placeholder="Pseudo (existant ou nouveau joueur)"
              value={pseudoSaisie}
              onChange={(e) => setPseudoSaisie(e.target.value)}
              className="min-w-[180px] flex-1 rounded-xl border border-sky-300/30 bg-[#103D78] px-3 py-2 text-white"
            />
            <datalist id="liste-pseudos-opc">
              {joueurs.map((j) => (
                <option key={j.id} value={j.pseudo} />
              ))}
            </datalist>

            <select
              value={modeValeur}
              onChange={(e) => setModeValeur(e.target.value as "delta" | "definir")}
              className="rounded-xl border border-sky-300/30 bg-[#103D78] px-3 py-2 text-white"
            >
              <option value="delta">Ajouter / retirer (+/-)</option>
              <option value="definir">Définir le total exact</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              value={valeurSaisie}
              onChange={(e) => setValeurSaisie(e.target.value)}
              placeholder={modeVue === "gachette" ? "Jetons" : "Points"}
              className="w-36 rounded-xl border border-sky-300/30 bg-[#103D78] px-3 py-2 text-white"
            />
            <button
              type="button"
              onClick={() => void validerAjoutOuAjustement()}
              className="flex-1 rounded-xl bg-gradient-to-b from-emerald-300 to-emerald-500 px-3.5 py-2 font-black text-slate-950 shadow-md"
            >
              {modeVue === "gachette" ? "Valider joueur / jetons" : "Valider joueur / points"}
            </button>
          </div>
        </div>
      )}

      {modeVue === "gachette" && !chargement && classementTrie.length > 0 && (
        <div className="flex items-center justify-between px-4 text-[10px] font-extrabold uppercase tracking-wider text-sky-200">
          <span>Joueur</span>
          <div className="flex items-center gap-2">
            <span className="w-24 text-right text-emerald-300">Stack total</span>
            <span className="w-24 text-right text-amber-300">Dispo jeudi</span>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {chargement ? (
          <div className="rounded-2xl border border-sky-300/30 bg-[#0F3A73]/85 p-4 text-center text-sky-200">
            Chargement du classement...
          </div>
        ) : classementTrie.length === 0 ? (
          <div className="rounded-2xl border border-sky-300/30 bg-[#0F3A73]/85 p-4 text-center text-sky-200">
            {modeVue === "gachette"
              ? "Aucun joueur inscrit ou actif sur La Gachette pour le moment."
              : "Aucun joueur classé."}
          </div>
        ) : (
          classementTrie.map((j, idx) => {
            const dispoJeudi = calculerCaveAutoriseeGachette(j.jetonsGachette);
            const podium = modeVue === "championnat" ? STYLE_PODIUM_CHAMPIONNAT[idx] : undefined;

            return (
              <div
                key={j.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 transition ${
                  podium
                    ? podium.ligne
                    : "border-sky-300/30 bg-gradient-to-r from-[#124282]/92 via-[#0E366D]/92 to-[#0B2A57]/92 shadow-[0_10px_22px_-10px_rgba(2,12,30,0.75)] ring-1 ring-inset ring-white/15"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`w-7 shrink-0 font-black ${
                      podium ? podium.rang : "text-amber-200"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span
                    className={`truncate ${
                      podium ? podium.pseudo : "font-bold text-white"
                    }`}
                  >
                    {j.pseudo}
                  </span>
                </div>

                {modeVue === "gachette" ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="w-24 text-right font-black text-emerald-300">
                      {j.jetonsGachette.toLocaleString("fr-FR")}
                    </span>
                    <span
                      className={`w-24 rounded-lg border px-2 py-1 text-right text-[11px] font-black ${
                        dispoJeudi === 0
                          ? "border-rose-300/60 bg-rose-500/35 text-rose-100"
                          : "border-amber-300/70 bg-amber-400/25 text-amber-200"
                      }`}
                    >
                      {dispoJeudi === 0 ? "0 (out)" : `${dispoJeudi.toLocaleString("fr-FR")}`}
                    </span>
                  </div>
                ) : (
                  <span
                    className={`font-black ${
                      podium ? podium.points : "text-emerald-300"
                    }`}
                  >
                    {pointsDeLaPeriode(j)} pts
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
