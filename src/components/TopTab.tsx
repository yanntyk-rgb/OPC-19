import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  CAPITAL_INITIAL_GACHETTE,
  chargerStacksGachetteDb,
  STACKS_EXCEL_GACHETTE,
  type StackGachette,
} from "../lib/gachetteSync";

interface TopTabProps {
  isBureau: boolean;
  pointsSoireeJeudi?: Record<string, number>;
  moisSoireeJeudi?: string;
  modeVue?: "championnat" | "gachette";
}

type PeriodeClassement = "general" | "sept" | "oct" | "nov" | "dec";

interface JoueurClassement {
  id: string;
  pseudo: string;
  pointsGeneral: number;
  pointsSept: number;
  pointsOct: number;
  pointsNov: number;
  pointsDec: number;
  jetonsGachette: number;
}

const PERIODES: { key: PeriodeClassement; label: string }[] = [
  { key: "general", label: "Général" },
  { key: "sept", label: "Sept." },
  { key: "oct", label: "Oct." },
  { key: "nov", label: "Nov." },
  { key: "dec", label: "Déc. (live)" },
];

function lireCachePoints(): Record<string, Partial<Record<PeriodeClassement, number>>> {
  try {
    for (const cle of ["opc-classement-v1", "opc-points-jeudi-v1", "opc-top-jeudi-v1"]) {
      const raw = localStorage.getItem(cle);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, Partial<Record<PeriodeClassement, number>>>;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function extrairePointsPeriode(row: Record<string, unknown>, periode: PeriodeClassement): number {
  const candidats: Record<PeriodeClassement, string[]> = {
    general: ["points_general", "total_points", "points", "pts_general", "general"],
    sept: ["points_sept", "sept", "septembre", "pts_sept"],
    oct: ["points_oct", "oct", "octobre", "pts_oct"],
    nov: ["points_nov", "nov", "novembre", "pts_nov"],
    dec: ["points_dec", "dec", "decembre", "décembre", "pts_dec"],
  };
  for (const col of candidats[periode]) {
    const val = row[col];
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (typeof val === "string" && val.trim() !== "" && Number.isFinite(Number(val))) {
      return Number(val);
    }
  }
  return 0;
}

function normaliserMois(valeur: unknown): PeriodeClassement | null {
  const s = String(valeur ?? "").toLowerCase();
  if (s.includes("sept") || s.includes("-09-")) return "sept";
  if (s.includes("oct") || s.includes("-10-")) return "oct";
  if (s.includes("nov") || s.includes("-11-")) return "nov";
  if (s.includes("dec") || s.includes("déc") || s.includes("-12-")) return "dec";
  return null;
}

export function TopTab({
  isBureau,
  pointsSoireeJeudi = {},
  moisSoireeJeudi = "dec",
  modeVue = "championnat",
}: TopTabProps) {
  const [periode, setPeriode] = useState<PeriodeClassement>("general");
  const [joueurs, setJoueurs] = useState<JoueurClassement[]>([]);
  const [stacksDb, setStacksDb] = useState<StackGachette[]>([]);
  const [chargement, setChargement] = useState(true);
  const [saisieOuverte, setSaisieOuverte] = useState(false);
  const [cibleId, setCibleId] = useState("");
  const [deltaPoints, setDeltaPoints] = useState("10");
  const [message, setMessage] = useState<string | null>(null);

  const chargerDonnees = async () => {
    setChargement(true);

    const [profilsRes, stacksData, resClass, resJeudi, resEpreuves] = await Promise.all([
      supabase.from("profils").select("*"),
      chargerStacksGachetteDb(),
      supabase.from("classements").select("*"),
      supabase.from("resultats_jeudi").select("*"),
      supabase.from("epreuves_resultats").select("*"),
    ]);

    const profilsRows = Array.isArray(profilsRes.data) ? profilsRes.data : [];
    const cacheLocal = lireCachePoints();

    const aggTable = new Map<
      string,
      { general: number; sept: number; oct: number; nov: number; dec: number }
    >();

    const ajouterPoints = (cleBrute: unknown, ptsBruts: unknown, moisSource: unknown) => {
      const cle = String(cleBrute ?? "").trim().toLowerCase();
      if (!cle) return;
      const pts = Number(ptsBruts) || 0;
      const courant = aggTable.get(cle) ?? {
        general: 0,
        sept: 0,
        oct: 0,
        nov: 0,
        dec: 0,
      };
      const mois = normaliserMois(moisSource);
      if (mois) {
        courant[mois] += pts;
        courant.general += pts;
      } else {
        courant.general += pts;
      }
      aggTable.set(cle, courant);
    };

    const ajouterLigneTable = (row: Record<string, unknown>) => {
      const mois = row.mois ?? row.periode ?? row.date_soiree ?? row.date_epreuve ?? row.date;
      const classementVal = row.classement;

      if (classementVal) {
        let parsed: unknown = classementVal;
        if (typeof classementVal === "string") {
          try {
            parsed = JSON.parse(classementVal);
          } catch {
            parsed = null;
          }
        }
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item === "object") {
              const obj = item as Record<string, unknown>;
              ajouterPoints(
                obj.pseudo ?? obj.joueur ?? obj.nom ?? obj.user_id,
                obj.points ?? obj.pts ?? obj.score,
                mois,
              );
            }
          }
          return;
        }
        if (parsed && typeof parsed === "object") {
          for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof v === "number" || typeof v === "string") {
              ajouterPoints(k, v, mois);
            } else if (v && typeof v === "object") {
              const obj = v as Record<string, unknown>;
              ajouterPoints(k, obj.points ?? obj.pts ?? obj.score, mois);
            }
          }
          return;
        }
      }

      ajouterPoints(
        row.pseudo ?? row.joueur ?? row.nom ?? row.user_id,
        row.points ?? row.pts ?? row.score,
        mois,
      );
    };

    for (const src of [resClass.data, resJeudi.data, resEpreuves.data]) {
      if (Array.isArray(src)) {
        for (const r of src) ajouterLigneTable(r as Record<string, unknown>);
      }
    }

    const mapStacks = new Map<string, StackGachette>();
    for (const s of stacksData) {
      mapStacks.set(String(s.joueurId), s);
      mapStacks.set(s.pseudo.trim().toLowerCase(), s);
    }

    const liste: JoueurClassement[] = [];
    const vus = new Set<string>();

    for (const p of profilsRows) {
      const raw = p as Record<string, unknown>;
      const id = String(raw.id ?? "");
      const pseudo = String(
        raw.pseudo ||
          raw.prenom ||
          (typeof raw.email === "string" ? raw.email.split("@")[0] : "") ||
          "Membre",
      ).trim();
      const cle = pseudo.toLowerCase();
      vus.add(id);
      vus.add(cle);

      const stackMatch = mapStacks.get(id) || mapStacks.get(cle);
      const fromTable = aggTable.get(cle) || aggTable.get(id.toLowerCase());
      const fromCache = cacheLocal[cle] || cacheLocal[id] || {};

      const pSept =
        extrairePointsPeriode(raw, "sept") || fromTable?.sept || Number(fromCache.sept ?? 0) || 0;
      const pOct =
        extrairePointsPeriode(raw, "oct") || fromTable?.oct || Number(fromCache.oct ?? 0) || 0;
      const pNov =
        extrairePointsPeriode(raw, "nov") || fromTable?.nov || Number(fromCache.nov ?? 0) || 0;
      const pDec =
        extrairePointsPeriode(raw, "dec") || fromTable?.dec || Number(fromCache.dec ?? 0) || 0;
      const pGen =
        extrairePointsPeriode(raw, "general") ||
        fromTable?.general ||
        Number(fromCache.general ?? 0) ||
        pSept + pOct + pNov + pDec;

      liste.push({
        id,
        pseudo,
        pointsGeneral: pGen,
        pointsSept: pSept,
        pointsOct: pOct,
        pointsNov: pNov,
        pointsDec: pDec,
        jetonsGachette: stackMatch ? stackMatch.jetonsRestants : CAPITAL_INITIAL_GACHETTE,
      });
    }

    for (const s of [
      ...stacksData,
      ...STACKS_EXCEL_GACHETTE.map((x, i) => ({
        joueurId: `excel-${i + 1}`,
        pseudo: x.pseudo,
        jetonsRestants: x.jetons,
      })),
    ]) {
      const cle = s.pseudo.trim().toLowerCase();
      if (vus.has(String(s.joueurId)) || vus.has(cle)) continue;
      vus.add(String(s.joueurId));
      vus.add(cle);
      const fromTable = aggTable.get(cle);
      liste.push({
        id: String(s.joueurId),
        pseudo: s.pseudo.trim(),
        pointsGeneral: fromTable?.general ?? 0,
        pointsSept: fromTable?.sept ?? 0,
        pointsOct: fromTable?.oct ?? 0,
        pointsNov: fromTable?.nov ?? 0,
        pointsDec: fromTable?.dec ?? 0,
        jetonsGachette: s.jetonsRestants,
      });
    }

    setStacksDb(stacksData);
    setJoueurs(liste);
    if (!cibleId && liste[0]) setCibleId(liste[0].id);
    setChargement(false);
  };

  useEffect(() => {
    chargerDonnees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeVue]);

  const pointsDeLaPeriode = (j: JoueurClassement) => {
    const base =
      periode === "general"
        ? j.pointsGeneral
        : periode === "sept"
        ? j.pointsSept
        : periode === "oct"
        ? j.pointsOct
        : periode === "nov"
        ? j.pointsNov
        : j.pointsDec;
    const bonusJeudi = periode === moisSoireeJeudi ? Number(pointsSoireeJeudi[j.pseudo] || 0) : 0;
    return base + bonusJeudi;
  };

  const classementTrie = useMemo(() => {
    if (modeVue === "gachette") {
      return [...joueurs].sort(
        (a, b) => b.jetonsGachette - a.jetonsGachette || a.pseudo.localeCompare(b.pseudo),
      );
    }
    return [...joueurs].sort(
      (a, b) => pointsDeLaPeriode(b) - pointsDeLaPeriode(a) || a.pseudo.localeCompare(b.pseudo),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joueurs, modeVue, periode, pointsSoireeJeudi, moisSoireeJeudi]);

  const appliquerPoints = async () => {
    if (!isBureau || !cibleId) return;
    const joueur = joueurs.find((j) => j.id === cibleId);
    if (!joueur || joueur.id.startsWith("excel-")) {
      setMessage("Sélectionne un membre présent dans Supabase.");
      return;
    }

    const delta = Number(deltaPoints) || 0;
    const colonne =
      periode === "general"
        ? "points_general"
        : periode === "sept"
        ? "points_sept"
        : periode === "oct"
        ? "points_oct"
        : periode === "nov"
        ? "points_nov"
        : "points_dec";
    const nouveauTotal = Math.max(0, pointsDeLaPeriode(joueur) + delta);

    const { error } = await supabase
      .from("profils")
      .update({ [colonne]: nouveauTotal })
      .eq("id", joueur.id);

    if (error) {
      setMessage(`Erreur : ${error.message}`);
      return;
    }
    setMessage(`${joueur.pseudo} mis à jour (${nouveauTotal} pts).`);
    setSaisieOuverte(false);
    await chargerDonnees();
  };

  return (
    <div className="space-y-3 text-xs text-sky-50">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/35 bg-[#103D78]/90 p-3">
        <div>
          <h2 className="text-sm font-extrabold text-amber-200">
            {modeVue === "gachette" ? "Classement La Gachette" : "Classement Championnat (Jeudi)"}
          </h2>
          <p className="text-[11px] text-sky-200">
            {modeVue === "gachette"
              ? `${classementTrie.length} joueur(s) • ${stacksDb.length} entrée(s) base`
              : `${classementTrie.length} joueur(s) classé(s)`}
          </p>
        </div>

        {isBureau && modeVue === "championnat" && (
          <button
            type="button"
            onClick={() => setSaisieOuverte((v) => !v)}
            className="rounded-xl bg-amber-300 px-3 py-1.5 font-black text-slate-950 hover:bg-amber-200"
          >
            {saisieOuverte ? "Fermer" : "Ajuster points"}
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
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                periode === p.key
                  ? "bg-amber-300 text-slate-950"
                  : "border border-sky-300/30 bg-[#0F3A73]/90 text-sky-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-300/40 bg-emerald-950/60 px-3 py-2 text-emerald-100">
          {message}
        </div>
      )}

      {isBureau && saisieOuverte && modeVue === "championnat" && (
        <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-amber-300/40 bg-[#0A264E] p-3">
          <select
            value={cibleId}
            onChange={(e) => setCibleId(e.target.value)}
            className="flex-1 rounded-xl border border-sky-300/30 bg-[#103D78] px-3 py-2 text-white"
          >
            {joueurs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.pseudo}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={deltaPoints}
            onChange={(e) => setDeltaPoints(e.target.value)}
            className="w-24 rounded-xl border border-sky-300/30 bg-[#103D78] px-3 py-2 text-white"
          />
          <button
            type="button"
            onClick={appliquerPoints}
            className="rounded-xl bg-emerald-400 px-3.5 py-2 font-black text-slate-950"
          >
            Valider
          </button>
        </div>
      )}

      <div className="space-y-1.5">
        {chargement ? (
          <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center text-sky-200">
            Chargement du classement...
          </div>
        ) : (
          classementTrie.map((j, idx) => (
            <div
              key={j.id}
              className="flex items-center justify-between rounded-2xl border border-sky-300/25 bg-[#0F3A73]/90 px-4 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 font-black text-amber-200">#{idx + 1}</span>
                <span className="font-bold text-white">{j.pseudo}</span>
              </div>
              <span className="font-black text-emerald-300">
                {modeVue === "gachette"
                  ? `${j.jetonsGachette.toLocaleString("fr-FR")} jetons`
                  : `${pointsDeLaPeriode(j)} pts`}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
