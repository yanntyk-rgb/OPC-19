import { useMemo, useState } from "react";

type ModeSolver = "preflop" | "cote";
type Position = "UTG" | "MP" | "CO" | "BTN" | "SB" | "BB";
type Rue = "flop" | "turn";

const RANGS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"] as const;
type Rang = (typeof RANGS)[number];

const VALEUR_RANG: Record<Rang, number> = {
  A: 14,
  K: 13,
  Q: 12,
  J: 11,
  T: 10,
  "9": 9,
  "8": 8,
  "7": 7,
  "6": 6,
  "5": 5,
  "4": 4,
  "3": 3,
  "2": 2,
};

const BONUS_POSITION: Record<Position, number> = {
  UTG: 0,
  MP: 6,
  CO: 14,
  BTN: 24,
  SB: 18,
  BB: 10,
};

const PRESETS_OUTS: { label: string; outs: number; emoji: string }[] = [
  { label: "Couleur", outs: 9, emoji: "💧" },
  { label: "Quinte 2 bouts", outs: 8, emoji: "↔️" },
  { label: "Quinte ventrale", outs: 4, emoji: "🎯" },
  { label: "2 cartes au-dessus", outs: 6, emoji: "⬆️" },
  { label: "Couleur + Ventrale", outs: 12, emoji: "🔥" },
  { label: "Couleur + 2 bouts", outs: 15, emoji: "🚀" },
];

const PRESETS_PREFLOP: {
  label: string;
  c1: Rang;
  c2: Rang;
  assortie: boolean;
  position: Position;
  stackBB: number;
}[] = [
  { label: "AA", c1: "A", c2: "A", assortie: false, position: "UTG", stackBB: 30 },
  { label: "AKs", c1: "A", c2: "K", assortie: true, position: "BTN", stackBB: 22 },
  { label: "72o", c1: "7", c2: "2", assortie: false, position: "CO", stackBB: 18 },
  { label: "Push 8 BB BTN", c1: "K", c2: "9", assortie: true, position: "BTN", stackBB: 8 },
];

type VerdictAction = "ALL-IN" | "RAISE" | "CALL / DÉFENDRE" | "FOLD";

function calculerScoreMain(c1: Rang, c2: Rang, assortie: boolean): number {
  const v1 = VALEUR_RANG[c1];
  const v2 = VALEUR_RANG[c2];
  const haute = Math.max(v1, v2);
  const basse = Math.min(v1, v2);

  if (v1 === v2) {
    return 44 + haute * 4;
  }

  let score = haute * 3.1 + basse * 2.1;
  if (assortie) score += 8;
  const ecart = haute - basse;
  if (ecart === 1) score += 4;
  else if (ecart === 2) score += 2;
  else if (ecart >= 5) score -= 5;

  return Math.max(10, Math.min(98, Math.round(score)));
}

function evaluerActionPreflop(
  c1: Rang,
  c2: Rang,
  assortie: boolean,
  position: Position,
  stackBB: number,
  nomMain: string,
): { action: VerdictAction; couleur: string; badge: string; detail: string } {
  const estPaire = c1 === c2;
  const scoreBase = calculerScoreMain(c1, c2, !estPaire && assortie);
  const scoreEffectif = scoreBase + BONUS_POSITION[position];

  if (stackBB <= 12) {
    const seuilPush = stackBB <= 7 ? 56 : 64;
    if (scoreEffectif >= seuilPush) {
      return {
        action: "ALL-IN",
        couleur:
          "border-rose-300/80 bg-gradient-to-r from-rose-600/90 to-red-700/90 text-white",
        badge: "Tapis recommandé",
        detail: `À ${stackBB} BB en ${position}, ${nomMain} a assez de fold equity et de force pour pousser tout ton stack.`,
      };
    }
    return {
      action: "FOLD",
      couleur: "border-slate-400/50 bg-slate-800/85 text-slate-200",
      badge: "Économise tes jetons",
      detail: `À ${stackBB} BB en ${position}, ${nomMain} est un peu trop juste pour partir à tapis. Attends un meilleur spot.`,
    };
  }

  const seuilRaise = position === "UTG" ? 72 : position === "MP" ? 68 : 62;
  const seuilCall = seuilRaise - 12;

  if (scoreEffectif >= seuilRaise) {
    return {
      action: "RAISE",
      couleur:
        "border-emerald-300/80 bg-gradient-to-r from-emerald-500/90 to-teal-600/90 text-slate-950",
      badge: "Relance (2x à 2,5x BB)",
      detail: `Très bon spot en ${position} avec ${nomMain}. Prends l'initiative pour faire grossir le pot ou voler les blindes.`,
    };
  }

  if (scoreEffectif >= seuilCall && (position === "BTN" || position === "SB" || position === "BB")) {
    return {
      action: "CALL / DÉFENDRE",
      couleur:
        "border-amber-200/80 bg-gradient-to-r from-amber-300/95 to-amber-500/95 text-slate-950",
      badge: "Jouable selon l'action",
      detail: `Avec ${nomMain} en ${position}, tu peux défendre ou suivre une petite relance, surtout en position.`,
    };
  }

  return {
    action: "FOLD",
    couleur: "border-slate-400/50 bg-slate-800/85 text-slate-200",
    badge: "Main trop faible",
    detail: `En ${position}, ${nomMain} risque de te mettre dans des coups compliqués hors de position. Jette proprement.`,
  };
}

function libelleMain(c1: Rang, c2: Rang, assortie: boolean): string {
  const v1 = VALEUR_RANG[c1];
  const v2 = VALEUR_RANG[c2];
  if (v1 === v2) return `${c1}${c2}`;
  const first = v1 > v2 ? c1 : c2;
  const second = v1 > v2 ? c2 : c1;
  return `${first}${second}${assortie ? "s" : "o"}`;
}

function classeCaseGrille(action: VerdictAction, selectionnee: boolean): string {
  const ring = selectionnee ? "ring-2 ring-white z-10 scale-[1.06]" : "";
  switch (action) {
    case "ALL-IN":
      return `bg-rose-600 text-white ${ring}`;
    case "RAISE":
      return `bg-emerald-500 text-slate-950 ${ring}`;
    case "CALL / DÉFENDRE":
      return `bg-amber-300 text-slate-950 ${ring}`;
    default:
      return `bg-slate-800/85 text-slate-400 ${ring}`;
  }
}

export function PokerSolverWidget() {
  const [mode, setMode] = useState<ModeSolver>("preflop");
  const [afficherGrille, setAfficherGrille] = useState(false);

  // État Préflop
  const [carte1, setCarte1] = useState<Rang>("A");
  const [carte2, setCarte2] = useState<Rang>("K");
  const [assortie, setAssortie] = useState(true);
  const [position, setPosition] = useState<Position>("BTN");
  const [stackBB, setStackBB] = useState(18);

  // État Cote du pot
  const [pot, setPot] = useState(1200);
  const [miseAPayer, setMiseAPayer] = useState(400);
  const [outs, setOuts] = useState(9);
  const [rue, setRue] = useState<Rue>("flop");

  const estPaire = carte1 === carte2;
  const nomMain = useMemo(
    () => libelleMain(carte1, carte2, !estPaire && assortie),
    [carte1, carte2, assortie, estPaire],
  );

  const verdictPreflop = useMemo(
    () => evaluerActionPreflop(carte1, carte2, !estPaire && assortie, position, stackBB, nomMain),
    [carte1, carte2, assortie, estPaire, position, stackBB, nomMain],
  );

  const verdictCote = useMemo(() => {
    const potTotalApresCall = Math.max(1, pot + miseAPayer);
    const coteRequise = (miseAPayer / potTotalApresCall) * 100;
    const equiteEstimee = Math.min(99, rue === "flop" ? outs * 4 : outs * 2);
    const rentable = equiteEstimee >= coteRequise;

    return {
      coteRequise: coteRequise.toFixed(1),
      equiteEstimee,
      rentable,
      marge: (equiteEstimee - coteRequise).toFixed(1),
    };
  }, [pot, miseAPayer, outs, rue]);

  return (
    <section className="space-y-3 rounded-2xl border border-sky-200/45 bg-gradient-to-b from-[#134485]/94 to-[#0A264E]/94 p-4 text-xs text-sky-50 shadow-[0_20px_42px_-12px_rgba(2,12,30,0.85)] ring-1 ring-inset ring-white/20 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-amber-200 drop-shadow">
            🧠 Mini-Solver Poker OPC
          </h2>
          <p className="text-[11px] text-sky-200">
            Outil rapide &amp; ludique pour tester un spot préflop ou une cote du pot.
          </p>
        </div>

        <div className="flex rounded-xl border border-sky-300/35 bg-[#082042] p-0.5">
          <button
            type="button"
            onClick={() => setMode("preflop")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              mode === "preflop"
                ? "bg-amber-300 text-slate-950"
                : "text-sky-200 hover:text-white"
            }`}
          >
            Préflop
          </button>
          <button
            type="button"
            onClick={() => setMode("cote")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              mode === "cote"
                ? "bg-amber-300 text-slate-950"
                : "text-sky-200 hover:text-white"
            }`}
          >
            Cote du pot
          </button>
        </div>
      </div>

      {mode === "preflop" ? (
        <div className="space-y-3">
          {/* Presets 1 clic */}
          <div className="flex flex-wrap gap-1.5">
            {PRESETS_PREFLOP.map((p) => {
              const actif =
                carte1 === p.c1 &&
                carte2 === p.c2 &&
                position === p.position &&
                stackBB === p.stackBB &&
                (p.c1 === p.c2 || assortie === p.assortie);
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setCarte1(p.c1);
                    setCarte2(p.c2);
                    setAssortie(p.assortie);
                    setPosition(p.position);
                    setStackBB(p.stackBB);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                    actif
                      ? "border-amber-200/80 bg-amber-300/30 text-amber-100"
                      : "border-sky-300/25 bg-[#082042]/90 text-sky-200 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Sélection de la main */}
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-sky-200">Carte 1</span>
              <select
                value={carte1}
                onChange={(e) => setCarte1(e.target.value as Rang)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#082042] px-2.5 py-2 text-sm font-black text-white"
              >
                {RANGS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-sky-200">Carte 2</span>
              <select
                value={carte2}
                onChange={(e) => setCarte2(e.target.value as Rang)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#082042] px-2.5 py-2 text-sm font-black text-white"
              >
                {RANGS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-sky-200">Couleur</span>
              <button
                type="button"
                disabled={estPaire}
                onClick={() => setAssortie((v) => !v)}
                className={`w-full rounded-xl border py-2 text-xs font-extrabold transition disabled:opacity-45 ${
                  !estPaire && assortie
                    ? "border-amber-200/70 bg-amber-300/25 text-amber-200"
                    : "border-sky-300/30 bg-[#082042] text-sky-200"
                }`}
              >
                {estPaire ? "Paire" : assortie ? "Assortie (s)" : "Offsuit (o)"}
              </button>
            </div>
          </div>

          {/* Position */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-sky-200">Ta position</span>
            <div className="grid grid-cols-6 gap-1">
              {(["UTG", "MP", "CO", "BTN", "SB", "BB"] as Position[]).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosition(pos)}
                  className={`rounded-lg border py-1.5 text-[11px] font-extrabold transition ${
                    position === pos
                      ? "border-amber-200/80 bg-amber-300 text-slate-950"
                      : "border-sky-300/25 bg-[#082042] text-sky-200 hover:text-white"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          {/* Stack en BB */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-sky-200">Ton tapis</span>
              <span className="rounded-full bg-[#082042] px-2.5 py-0.5 text-[11px] font-black text-amber-200">
                {stackBB} BB {stackBB <= 12 ? "• Zone Push/Fold" : "• Jeu standard"}
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={60}
              value={stackBB}
              onChange={(e) => setStackBB(Number(e.target.value))}
              className="w-full accent-amber-300"
            />
          </div>

          {/* Résultat */}
          <div className={`space-y-1 rounded-2xl border p-3 shadow-lg ${verdictPreflop.couleur}`}>
            <div className="flex items-center justify-between">
              <span className="text-base font-black tracking-wide">
                {nomMain} → {verdictPreflop.action}
              </span>
              <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-bold">
                {verdictPreflop.badge}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed opacity-95">{verdictPreflop.detail}</p>
          </div>

          {/* Matrice 13x13 repliable */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setAfficherGrille((v) => !v)}
              className="w-full rounded-xl border border-sky-300/30 bg-[#082042]/90 py-2 text-[11px] font-bold text-amber-200 transition hover:bg-[#0A2954]"
            >
              {afficherGrille ? "Masquer la grille 13×13" : "Voir la grille des mains (13×13)"}
            </button>

            {afficherGrille && (
              <div className="overflow-x-auto rounded-xl border border-sky-300/25 bg-[#082042] p-2">
                <div className="grid min-w-[320px] grid-cols-13 gap-0.5">
                  {RANGS.map((r1, i) =>
                    RANGS.map((r2, j) => {
                      const estSuited = i < j;
                      const estPair = i === j;
                      const cA = estSuited ? r1 : r2;
                      const cB = estSuited ? r2 : r1;
                      const label = estPair
                        ? `${r1}${r2}`
                        : estSuited
                        ? `${r1}${r2}s`
                        : `${r2}${r1}o`;
                      const evalCase = evaluerActionPreflop(
                        r1,
                        r2,
                        estSuited,
                        position,
                        stackBB,
                        label,
                      );
                      const selectionnee =
                        (carte1 === cA && carte2 === cB && (estPair || assortie === estSuited)) ||
                        (carte1 === cB && carte2 === cA && (estPair || assortie === estSuited));

                      return (
                        <button
                          key={`${r1}-${r2}`}
                          type="button"
                          onClick={() => {
                            setCarte1(cA);
                            setCarte2(cB);
                            if (!estPair) setAssortie(estSuited);
                          }}
                          className={`rounded py-1 text-[8px] font-black leading-none transition ${classeCaseGrille(
                            evalCase.action,
                            selectionnee,
                          )}`}
                          title={`${label} → ${evalCase.action}`}
                        >
                          {label}
                        </button>
                      );
                    }),
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pot & mise */}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-sky-200">Pot actuel</span>
              <input
                type="number"
                min={0}
                step={50}
                value={pot}
                onChange={(e) => setPot(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-sky-300/30 bg-[#082042] px-3 py-2 text-sm font-bold text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-sky-200">Mise à payer</span>
              <input
                type="number"
                min={0}
                step={50}
                value={miseAPayer}
                onChange={(e) => setMiseAPayer(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-sky-300/30 bg-[#082042] px-3 py-2 text-sm font-bold text-white"
              />
            </label>
          </div>

          {/* Rue + Outs */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {(["flop", "turn"] as Rue[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRue(r)}
                  className={`rounded-lg border px-3 py-1 text-[11px] font-bold capitalize ${
                    rue === r
                      ? "border-amber-200/80 bg-amber-300 text-slate-950"
                      : "border-sky-300/25 bg-[#082042] text-sky-200"
                  }`}
                >
                  {r === "flop" ? "Au Flop (x4)" : "Au Turn (x2)"}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase text-sky-200">Outs :</span>
              <input
                type="number"
                min={1}
                max={25}
                value={outs}
                onChange={(e) => setOuts(Math.max(1, Math.min(25, Number(e.target.value) || 1)))}
                className="w-16 rounded-lg border border-sky-300/30 bg-[#082042] px-2 py-1 text-center text-xs font-black text-amber-200"
              />
            </label>
          </div>

          {/* Raccourcis ludiques */}
          <div className="flex flex-wrap gap-1.5">
            {PRESETS_OUTS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setOuts(p.outs)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                  outs === p.outs
                    ? "border-amber-200/80 bg-amber-300/30 text-amber-100"
                    : "border-sky-300/25 bg-[#082042]/90 text-sky-200 hover:text-white"
                }`}
              >
                {p.emoji} {p.label} ({p.outs})
              </button>
            ))}
          </div>

          {/* Verdict Cote */}
          <div
            className={`space-y-1.5 rounded-2xl border p-3 shadow-lg ${
              verdictCote.rentable
                ? "border-emerald-300/80 bg-gradient-to-r from-emerald-500/90 to-teal-600/90 text-slate-950"
                : "border-rose-300/80 bg-gradient-to-r from-rose-600/90 to-red-700/90 text-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-base font-black">
                {verdictCote.rentable ? "CALL RENTABLE (EV+)" : "FOLD (EV-)"}
              </span>
              <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-bold">
                {verdictCote.rentable ? "+" : ""}
                {verdictCote.marge}% marge
              </span>
            </div>
            <p className="text-[11px] font-semibold">
              Ton équité estimée : <strong>~{verdictCote.equiteEstimee}%</strong> • Cote nécessaire :{" "}
              <strong>{verdictCote.coteRequise}%</strong>
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
