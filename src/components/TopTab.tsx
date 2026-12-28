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

    const [profilsRes, stacksData] = await Promise.all([
      supabase.from("profils").select("*"),
      chargerStacksGachetteDb(),
    ]);

    const profilsRows = Array.isArray(profilsRes.data) ? profilsRes.data : [];

    const mapStacks = new Map<string, StackGachette>();
    for (const s of stacksData) {
      mapStacks.set(String(s.joueurId), s);
      mapStacks.set(s.pseudo.trim().toLowerCase(), s);
    }

    const liste: JoueurClassement[] = [];
    const vus = new Set<string>();

    for (const p of profilsRows) {
      const id = String(p.id);
      const pseudo = String(p.pseudo || p.prenom || p.email?.split("@")[0] || "Membre").trim();
      const cle = pseudo.toLowerCase();
      vus.add(id);
      vus.add(cle);

      const stackMatch = mapStacks.get(id) || mapStacks.get(cle);
      const raw = p as Record<string, unknown>;

      liste.push({
        id,
        pseudo,
        pointsGeneral: Number(raw.points_general ?? raw.points ?? 0) || 0,
        pointsSept: Number(raw.points_sept ?? 0) || 0,
        pointsOct: Number(raw.points_oct ?? 0) || 0,
        pointsNov: Number(raw.points_nov ?? 0) || 0,
        pointsDec: Number(raw.points_dec ?? 0) || 0,
        jetonsGachette: stackMatch ? stackMatch.jetonsRestants : CAPITAL_INITIAL_GACHETTE,
      });
    }

    // Ajoute les joueurs Excel / gachette_stacks absents de profils pour garder la liste complète
    for (const s of [...stacksData, ...STACKS_EXCEL_GACHETTE.map((x, i) => ({
      joueurId: `excel-${i + 1}`,
      pseudo: x.pseudo,
      jetonsRestants: x.jetons,
    }))]) {
      const cle = s.pseudo.trim().toLowerCase();
      if (vus.has(String(s.joueurId)) || vus.has(cle)) continue;
      vus.add(String(s.joueurId));
      vus.add(cle);
      liste.push({
        id: String(s.joueurId),
        pseudo: s.pseudo.trim(),
        pointsGeneral: 0,
        pointsSept: 0,
        pointsOct: 0,
        pointsNov: 0,
        pointsDec: 0,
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
