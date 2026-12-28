import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  CAPITAL_INITIAL_GACHETTE,
  calculerCaveAutoriseeGachette,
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
  source: "jeudi" | "gachette" | "profils";
  pointsGeneral: number;
  pointsSept: number;
  pointsOct: number;
  pointsNov: number;
  pointsDec: number;
  jetonsGachette: number;
  nbManchesGachette: number;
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

  const [panneauOuvert, setPanneauOuvert] = useState(false);
  const [pseudoSaisie, setPseudoSaisie] = useState("");
  const [valeurSaisie, setValeurSaisie] = useState("10");
  const [modeValeur, setModeValeur] = useState<"delta" | "definir">("delta");
  const [message, setMessage] = useState<string | null>(null);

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
      const pseudo = String(r.pseudo ?? "").trim();
      if (!pseudo) continue;
      mapGachette.set(normaliserCle(pseudo), {
        pseudo,
        jetons: Math.max(0, toNombre(r.jetons_restants)),
        manches: Math.max(0, toNombre(r.nb_manches)),
      });
    }

    const agendaGachette = new Map<string, { pseudo: string; stack?: number }>();
    if (Array.isArray(agendaRes.data)) {
      for (const row of agendaRes.data) {
        const evId = String(row.evenement_id ?? "").toLowerCase();
        if (!evId.includes("gachette")) continue;
        const pseudo = String(row.pseudo ?? "").trim();
        if (!pseudo) continue;
        const cle = normaliserCle(pseudo);
        const stackSortie =
          typeof row.stack_sortie === "number" && Number.isFinite(row.stack_sortie)
            ? Math.max(0, row.stack_sortie)
            : undefined;
        agendaGachette.set(cle, { pseudo, stack: stackSortie });
      }
    }

    const liste: JoueurClassement[] = [];
    const clesVues = new Set<string>();

    for (const row of jeudiRows) {
      const r = row as Record<string, unknown>;
      const pseudo = String(r.pseudo ?? "").trim();
      if (!pseudo) continue;
      const cle = normaliserCle(pseudo);
      if (clesVues.has(cle)) continue;
      clesVues.add(cle);

      const gMatch = mapGachette.get(cle);
      const aMatch = agendaGachette.get(cle);
      liste.push({
        id: `jeudi-${cle}`,
        pseudo,
        source: "jeudi",
        pointsGeneral: toNombre(r.points_general),
        pointsSept: toNombre(r.points_sept),
        pointsOct: toNombre(r.points_oct),
        pointsNov: toNombre(r.points_nov),
        pointsDec: toNombre(r.points_dec),
        jetonsGachette: gMatch?.jetons ?? aMatch?.stack ?? CAPITAL_INITIAL_GACHETTE,
        nbManchesGachette: gMatch?.manches ?? (aMatch ? 1 : 0),
      });
    }

    for (const [cle, g] of mapGachette.entries()) {
      if (clesVues.has(cle)) continue;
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
        jetonsGachette: g.jetons,
        nbManchesGachette: g.manches,
      });
    }

    for (const row of profilsRows) {
      const r = row as Record<string, unknown>;
      const pseudo = String(
        r.pseudo || r.prenom || (typeof r.email === "string" ? r.email.split("@")[0] : "") || "",
      ).trim();
      if (!pseudo) continue;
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
        : j.pointsDec;
    const bonusJeudi = periode === moisSoireeJeudi ? toNombre(pointsSoireeJeudi[j.pseudo]) : 0;
    return base + bonusJeudi;
  };

  const classementTrie = useMemo(() => {
    if (modeVue === "gachette") {
      return joueurs
        .filter((j) => j.source === "gachette" || j.nbManchesGachette > 0)
        .sort((a, b) => b.jetonsGachette - a.jetonsGachette || a.pseudo.localeCompare(b.pseudo));
    }
    return [...joueurs].sort(
      (a, b) => pointsDeLaPeriode(b) - pointsDeLaPeriode(a) || a.pseudo.localeCompare(b.pseudo),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joueurs, modeVue, periode, pointsSoireeJeudi, moisSoireeJeudi]);

  const validerAjoutOuAjustement = async () => {
    if (!isBureau) return;
    const pseudo = pseudoSaisie.trim();
    if (!pseudo) {
      setMessage("Saisis ou sélectionne un pseudo.");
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

      if (existant && existant.source === "jeudi") {
        const { error } = await supabase
          .from("classement_jeudi")
          .update({ [col]: nouveauTotal, updated_at: new Date().toISOString() })
          .eq("pseudo", existant.pseudo);
        if (error) {
          setMessage(`Erreur : ${error.message}`);
          return;
        }
      } else {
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
      }
      setMessage(`${pseudo} mis à jour (${nouveauTotal} pts).`);
    }

    setPseudoSaisie("");
    setPanneauOuvert(false);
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

        {isBureau && (
          <button
            type="button"
            onClick={() => setPanneauOuvert((v) => !v)}
            className="rounded-xl bg-amber-300 px-3 py-1.5 font-black text-slate-950 hover:bg-amber-200"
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

      {isBureau && panneauOuvert && (
        <div className="space-y-2.5 rounded-2xl border border-amber-300/40 bg-[#0A264E] p-3">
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
              className="flex-1 rounded-xl bg-emerald-400 px-3.5 py-2 font-black text-slate-950"
            >
              {modeVue === "gachette" ? "Valider joueur / jetons" : "Valider joueur / points"}
            </button>
          </div>
        </div>
      )}

      {modeVue === "gachette" && !chargement && classementTrie.length > 0 && (
        <div className="grid grid-cols-[44px_1fr_auto_auto] items-center gap-2 px-4 text-[10px] font-extrabold uppercase tracking-wider text-sky-200">
          <span>Rang</span>
          <span>Joueur</span>
          <span className="text-right text-emerald-300">Stack total</span>
          <span className="rounded-md bg-amber-300/20 px-2 py-0.5 text-right text-amber-200">
            Stack dispo
          </span>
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
              ? "Aucun joueur inscrit ou actif sur La Gachette pour le moment."
              : "Aucun joueur classé."}
          </div>
        ) : (
          classementTrie.map((j, idx) => {
            const stackDispo = calculerCaveAutoriseeGachette(j.jetonsGachette);
            return (
              <div
                key={j.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-sky-300/25 bg-[#0F3A73]/90 px-4 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-7 shrink-0 font-black text-amber-200">#{idx + 1}</span>
                  <span className="truncate font-bold text-white">{j.pseudo}</span>
                </div>

                {modeVue === "gachette" ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-black text-emerald-300">
                      {j.jetonsGachette.toLocaleString("fr-FR")} jetons
                    </span>
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                        stackDispo === 0
                          ? "border-rose-300/60 bg-rose-500 text-white"
                          : "border-amber-200/80 bg-amber-300 text-slate-950 shadow-sm"
                      }`}
                    >
                      {stackDispo === 0
                        ? "0 dispo"
                        : `${stackDispo.toLocaleString("fr-FR")} dispo`}
                    </span>
                  </div>
                ) : (
                  <span className="shrink-0 font-black text-emerald-300">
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
