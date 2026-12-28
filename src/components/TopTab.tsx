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
  source: "profils" | "jeudi" | "gachette";
  pointsGeneral: number;
  pointsSept: number;
  pointsOct: number;
  pointsNov: number;
  pointsDec: number;
  jetonsGachette: number;
  aParticipeGachette: boolean;
}

const PERIODES: { key: PeriodeClassement; label: string }[] = [
  { key: "general", label: "Général" },
  { key: "sept", label: "Sept." },
  { key: "oct", label: "Oct." },
  { key: "nov", label: "Nov." },
  { key: "dec", label: "Déc. (live)" },
];

function normaliserCle(valeur: string): string {
  return valeur.toLowerCase().replace(/[._\s-]/g, "").trim();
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
    default:
      return "points_general";
  }
}

export function TopTab({
  isBureau,
  pointsSoireeJeudi = {},
  moisSoireeJeudi = "dec",
  modeVue = "championnat",
}: TopTabProps) {
  const [periode, setPeriode] = useState<PeriodeClassement>("general");
  const [joueurs, setJoueurs] = useState<JoueurClassement[]>([]);
  const [chargement, setChargement] = useState(true);
  const [saisieOuverte, setSaisieOuverte] = useState(false);
  const [cibleId, setCibleId] = useState("");
  const [deltaPoints, setDeltaPoints] = useState("10");
  const [message, setMessage] = useState<string | null>(null);

  const chargerDonnees = async () => {
    setChargement(true);
    setMessage(null);

    const [profilsRes, jeudiRes, stacksRawRes, agendaRes, stacksFallback] = await Promise.all([
      supabase.from("profils").select("*"),
      supabase.from("classement_jeudi").select("*"),
      supabase.from("gachette_stacks").select("joueur_id, pseudo, jetons_restants, updated_at"),
      supabase.from("agenda_inscriptions").select("user_id, pseudo, evenement_id, statut, stack_sortie"),
      chargerStacksGachetteDb(),
    ]);

    if (modeVue === "championnat" && jeudiRes.error) {
      setMessage(`Lecture classement_jeudi impossible : ${jeudiRes.error.message}`);
    }
    if (modeVue === "gachette" && stacksRawRes.error) {
      setMessage(`Lecture gachette_stacks impossible : ${stacksRawRes.error.message}`);
    }

    const profilsRows = Array.isArray(profilsRes.data) ? profilsRes.data : [];
    const jeudiRows = Array.isArray(jeudiRes.data) ? jeudiRes.data : [];
    const hasDbStacks = !stacksRawRes.error && Array.isArray(stacksRawRes.data) && stacksRawRes.data.length > 0;

    const stacksActifs: StackGachette[] = hasDbStacks
      ? stacksRawRes.data.map((row) => ({
          joueurId: String(row.joueur_id),
          pseudo: String(row.pseudo || "Membre"),
          jetonsRestants: Math.max(0, Number(row.jetons_restants) || 0),
          updatedAt: row.updated_at ? String(row.updated_at) : undefined,
        }))
      : [];

    // Joueurs ayant au moins une inscription / sortie sur une épreuve Gachette dans agenda_inscriptions
    const inscritsGachetteCles = new Set<string>();
    const stacksAgenda = new Map<string, number>();
    if (Array.isArray(agendaRes.data)) {
      for (const row of agendaRes.data) {
        const evId = String(row.evenement_id ?? "").toLowerCase();
        if (!evId.includes("gachette")) continue;
        const pseudo = String(row.pseudo ?? "").trim();
        const uid = String(row.user_id ?? "").trim();
        if (pseudo) inscritsGachetteCles.add(normaliserCle(pseudo));
        if (uid) inscritsGachetteCles.add(uid);
        if (typeof row.stack_sortie === "number" && Number.isFinite(row.stack_sortie)) {
          if (pseudo) stacksAgenda.set(normaliserCle(pseudo), Math.max(0, row.stack_sortie));
          if (uid) stacksAgenda.set(uid, Math.max(0, row.stack_sortie));
        }
      }
    }

    const mapStacks = new Map<string, StackGachette>();
    for (const s of stacksActifs) {
      mapStacks.set(String(s.joueurId), s);
      mapStacks.set(normaliserCle(s.pseudo), s);
    }

    const liste: JoueurClassement[] = [];
    const clesVues = new Set<string>();

    // 1. Table principale du championnat (32 joueurs)
    for (const row of jeudiRows) {
      const r = row as Record<string, unknown>;
      const pseudo = String(r.pseudo ?? "").trim();
      if (!pseudo) continue;
      const cle = normaliserCle(pseudo);
      if (clesVues.has(cle)) continue;
      clesVues.add(cle);

      const stackMatch = mapStacks.get(cle);
      const stackFromAgenda = stacksAgenda.get(cle);
      const aParticipe = Boolean(stackMatch) || inscritsGachetteCles.has(cle) || stackFromAgenda !== undefined;

      liste.push({
        id: `jeudi-${cle}`,
        pseudo,
        source: "jeudi",
        pointsGeneral: toNombre(r.points_general),
        pointsSept: toNombre(r.points_sept),
        pointsOct: toNombre(r.points_oct),
        pointsNov: toNombre(r.points_nov),
        pointsDec: toNombre(r.points_dec),
        jetonsGachette: stackFromAgenda ?? stackMatch?.jetonsRestants ?? CAPITAL_INITIAL_GACHETTE,
        aParticipeGachette: aParticipe,
      });
    }

    // 2. Comptes de profils non présents dans classement_jeudi
    for (const row of profilsRows) {
      const r = row as Record<string, unknown>;
      const id = String(r.id ?? "");
      const pseudo = String(
        r.pseudo ||
          r.prenom ||
          (typeof r.email === "string" ? r.email.split("@")[0] : "") ||
          "Membre",
      ).trim();
      const cle = normaliserCle(pseudo);
      if (!cle || clesVues.has(cle)) continue;
      clesVues.add(cle);

      const stackMatch = mapStacks.get(id) || mapStacks.get(cle);
      const stackFromAgenda = stacksAgenda.get(id) ?? stacksAgenda.get(cle);
      const aParticipe =
        Boolean(stackMatch) ||
        inscritsGachetteCles.has(id) ||
        inscritsGachetteCles.has(cle) ||
        stackFromAgenda !== undefined;

      liste.push({
        id: `profil-${id}`,
        pseudo,
        source: "profils",
        pointsGeneral: toNombre(r.points_general),
        pointsSept: toNombre(r.points_sept),
        pointsOct: toNombre(r.points_oct),
        pointsNov: toNombre(r.points_nov),
        pointsDec: toNombre(r.points_dec),
        jetonsGachette: stackFromAgenda ?? stackMatch?.jetonsRestants ?? CAPITAL_INITIAL_GACHETTE,
        aParticipeGachette: aParticipe,
      });
    }

    // 3. Stacks DB restants éventuels
    for (const s of stacksActifs) {
      const pseudo = s.pseudo.trim();
      const cle = normaliserCle(pseudo);
      if (!cle || clesVues.has(cle)) continue;
      clesVues.add(cle);

      liste.push({
        id: `gachette-${cle}`,
        pseudo,
        source: "gachette",
        pointsGeneral: 0,
        pointsSept: 0,
        pointsOct: 0,
        pointsNov: 0,
        pointsDec: 0,
        jetonsGachette: s.jetonsRestants,
        aParticipeGachette: true,
      });
    }

    // Note : stacksFallback (Excel) n'est PAS injecté en masse dans liste si aucun stack DB n'existe,
    // pour respecter la règle : n'afficher que les joueurs inscrits / actifs.
    void stacksFallback;

    setJoueurs(liste);
    setCibleId((prev) => (prev && liste.some((j) => j.id === prev) ? prev : liste[0]?.id ?? ""));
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
        : j.pointsDec;
    const bonusJeudi = periode === moisSoireeJeudi ? toNombre(pointsSoireeJeudi[j.pseudo]) : 0;
    return base + bonusJeudi;
  };

  const classementTrie = useMemo(() => {
    if (modeVue === "gachette") {
      return joueurs
        .filter((j) => j.aParticipeGachette)
        .sort((a, b) => b.jetonsGachette - a.jetonsGachette || a.pseudo.localeCompare(b.pseudo));
    }
    return [...joueurs].sort(
      (a, b) => pointsDeLaPeriode(b) - pointsDeLaPeriode(a) || a.pseudo.localeCompare(b.pseudo),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joueurs, modeVue, periode, pointsSoireeJeudi, moisSoireeJeudi]);

  const appliquerPoints = async () => {
    if (!isBureau || !cibleId) return;
    const joueur = joueurs.find((j) => j.id === cibleId);
    if (!joueur || joueur.source === "gachette") {
      setMessage("Sélectionne un joueur présent dans classement_jeudi ou profils.");
      return;
    }

    const delta = Number(deltaPoints) || 0;
    const col = colonnePeriode(periode);
    const nouveauTotal = Math.max(0, pointsDeLaPeriode(joueur) + delta);

    if (joueur.source === "jeudi") {
      const { error } = await supabase
        .from("classement_jeudi")
        .update({ [col]: nouveauTotal, updated_at: new Date().toISOString() })
        .eq("pseudo", joueur.pseudo);

      if (error) {
        setMessage(`Erreur : ${error.message}`);
        return;
      }
    } else {
      const profilId = joueur.id.replace(/^profil-/, "");
      const { error } = await supabase
        .from("profils")
        .update({ [col]: nouveauTotal })
        .eq("id", profilId);

      if (error) {
        setMessage(`Erreur : ${error.message}`);
        return;
      }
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
              ? `${classementTrie.length} joueur(s) inscrit(s) ou actif(s)`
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
            onClick={() => void appliquerPoints()}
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
        ) : classementTrie.length === 0 ? (
          <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center text-sky-200">
            {modeVue === "gachette"
              ? "Aucun joueur inscrit ou ayant enregistré un stack sur La Gachette pour le moment."
              : "Aucun joueur classé."}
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
