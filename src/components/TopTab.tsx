import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  CAPITAL_INITIAL_GACHETTE,
  chargerStacksGachetteDb,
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
  points: number;
  jetonsGachette: number;
  manchesGachette: number;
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
    const [{ data: profilsData }, stacksData] = await Promise.all([
      supabase
        .from("profils")
        .select("id, pseudo, prenom, points_general, points_sept, points_oct, points_nov, points_dec")
        .order("points_general", { ascending: false }),
      chargerStacksGachetteDb(),
    ]);

    const mapStacks = new Map<string, StackGachette>();
    for (const s of stacksData) {
      mapStacks.set(s.joueurId, s);
      mapStacks.set(s.pseudo.trim().toLowerCase(), s);
    }

    const liste: JoueurClassement[] = (profilsData ?? []).map((p) => {
      const pseudo = (p.pseudo || p.prenom || "Membre").trim();
      const stackMatch =
        mapStacks.get(String(p.id)) || mapStacks.get(pseudo.toLowerCase());
      return {
        id: String(p.id),
        pseudo,
        points: Number(p.points_general) || 0,
        jetonsGachette: stackMatch ? stackMatch.jetonsRestants : CAPITAL_INITIAL_GACHETTE,
        manchesGachette: 0,
      };
    });

    // Ajoute les joueurs présents dans gachette_stacks qui n'auraient pas encore de match exact
    for (const s of stacksData) {
      const existe = liste.some(
        (j) => j.id === s.joueurId || j.pseudo.toLowerCase() === s.pseudo.trim().toLowerCase(),
      );
      if (!existe) {
        liste.push({
          id: s.joueurId,
          pseudo: s.pseudo.trim(),
          points: 0,
          jetonsGachette: s.jetonsRestants,
          manchesGachette: 0,
        });
      }
    }

    // Stocke les points par période dans l'état via data attributes simples ou ref local
    setStacksDb(stacksData);
    setJoueurs(
      liste.map((j) => {
        const raw = (profilsData ?? []).find((p) => String(p.id) === j.id);
        const bonusJeudi =
          periode === moisSoireeJeudi ? Number(pointsSoireeJeudi[j.pseudo] || 0) : 0;
        const ptsBase =
          periode === "general"
            ? Number(raw?.points_general) || 0
            : periode === "sept"
            ? Number(raw?.points_sept) || 0
            : periode === "oct"
            ? Number(raw?.points_oct) || 0
            : periode === "nov"
            ? Number(raw?.points_nov) || 0
            : Number(raw?.points_dec) || 0;
        return { ...j, points: ptsBase + bonusJeudi };
      }),
    );
    if (!cibleId && liste[0]) setCibleId(liste[0].id);
    setChargement(false);
  };

  useEffect(() => {
    chargerDonnees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periode, moisSoireeJeudi]);

  const classementTrie = useMemo(() => {
    if (modeVue === "gachette") {
      return [...joueurs].sort(
        (a, b) => b.jetonsGachette - a.jetonsGachette || a.pseudo.localeCompare(b.pseudo),
      );
    }
    return [...joueurs].sort((a, b) => b.points - a.points || a.pseudo.localeCompare(b.pseudo));
  }, [joueurs, modeVue]);

  const appliquerPoints = async () => {
    if (!isBureau || !cibleId) return;
    const joueur = joueurs.find((j) => j.id === cibleId);
    if (!joueur) return;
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
    const nouveauTotal = Math.max(0, joueur.points + delta);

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
            {modeVue === "gachette" ? "Classement La Gachette" : "Classement Championnat"}
          </h2>
          <p className="text-[11px] text-sky-200">
            {modeVue === "gachette"
              ? `${stacksDb.length} stack(s) synchronisé(s) • base Excel 20 000`
              : "Points cumulés du club"}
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
                  : `${j.points} pts`}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
