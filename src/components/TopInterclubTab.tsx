import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { ResultatInterclub } from "../lib/interclubSync";
import { normaliserPseudoCanonique } from "../lib/sanctionsSync";

export interface JoueurClubOption {
  id: string;
  pseudo: string;
  identite?: string;
}

interface TopInterclubTabProps {
  isBureau: boolean;
  joueursClub: JoueurClubOption[];
  resultats: ResultatInterclub[];
  onEnregistrer: (row: ResultatInterclub) => Promise<boolean>;
  onSupprimer: (dateEpreuve: string, joueurId: string) => Promise<boolean | void>;
}

const MANCHES_INTERCLUB = [
  { date: "2026-10-25", label: "Manche 1 — Brive" },
  { date: "2026-11-29", label: "Manche 2 — OPC" },
  { date: "2027-01-10", label: "Manche 3 — Meyssac" },
  { date: "2027-02-21", label: "Manche 4 — Les Lotois" },
];

function parsePoints(val: string): number {
  const propre = Number(String(val).replace(",", ".").trim());
  return Number.isFinite(propre) ? Math.round(propre * 100) / 100 : 0;
}

function cleJoueur(pseudo: string, joueurId: string): string {
  const canon = normaliserPseudoCanonique(pseudo || "")
    .toLowerCase()
    .replace(/[._\s-]/g, "")
    .trim();
  if (canon === "yann" || canon === "yajariggs") return "yajariggs";
  return canon || joueurId.trim().toLowerCase();
}

export function TopInterclubTab({
  isBureau,
  joueursClub,
  resultats,
  onEnregistrer,
  onSupprimer,
}: TopInterclubTabProps) {
  const [saisieOuverte, setSaisieOuverte] = useState(false);
  const [afficherDetailManches, setAfficherDetailManches] = useState(false);

  const [dateManche, setDateManche] = useState("2026-10-25");
  const [mancheLabel, setMancheLabel] = useState("Manche 1 — Brive");
  const [joueurId, setJoueurId] = useState(() => joueursClub[0]?.id ?? "");
  const [place, setPlace] = useState("1");
  const [points, setPoints] = useState("100");
  const [enregistrement, setEnregistrement] = useState(false);
  const [suppressionCle, setSuppressionCle] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!joueurId && joueursClub[0]?.id) {
      setJoueurId(joueursClub[0].id);
    }
  }, [joueurId, joueursClub]);

  const classementPrincipal = useMemo(() => {
    const map = new Map<
      string,
      {
        joueurId: string;
        pseudo: string;
        pointsTotal: number;
        nbManches: number;
        meilleurePlace: number;
      }
    >();

    for (const r of resultats) {
      const cle = cleJoueur(r.pseudo, r.joueurId);
      const pseudoAffiche = cle === "yajariggs" ? "Yaja_Riggs" : r.pseudo;
      const courant = map.get(cle);
      if (!courant) {
        map.set(cle, {
          joueurId: r.joueurId,
          pseudo: pseudoAffiche,
          pointsTotal: r.points,
          nbManches: 1,
          meilleurePlace: r.place,
        });
      } else {
        courant.pointsTotal = Math.round((courant.pointsTotal + r.points) * 100) / 100;
        courant.nbManches += 1;
        courant.meilleurePlace = Math.min(courant.meilleurePlace, r.place);
        if (pseudoAffiche) courant.pseudo = pseudoAffiche;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.pointsTotal - a.pointsTotal ||
        a.meilleurePlace - b.meilleurePlace ||
        a.pseudo.localeCompare(b.pseudo),
    );
  }, [resultats]);

  const detailManches = useMemo(
    () =>
      [...resultats].sort((a, b) =>
        a.dateEpreuve !== b.dateEpreuve
          ? b.dateEpreuve.localeCompare(a.dateEpreuve)
          : a.place - b.place,
      ),
    [resultats],
  );

  const validerSaisie = async (e: FormEvent) => {
    e.preventDefault();
    if (!isBureau || enregistrement) return;

    const cibleId = joueurId || joueursClub[0]?.id;
    if (!cibleId || !dateManche) return;

    const joueur = joueursClub.find((j) => j.id === cibleId);
    const pseudoCanon =
      cleJoueur(joueur?.pseudo || "Membre", cibleId) === "yajariggs"
        ? "Yaja_Riggs"
        : joueur?.pseudo || "Membre";
    const placeNum = Math.max(1, Number(place) || 1);
    const pointsNum = parsePoints(points);

    setMessage(null);
    setEnregistrement(true);

    const ok = await onEnregistrer({
      dateEpreuve: dateManche,
      epreuveLabel: mancheLabel.trim() || `Manche Interclub (${dateManche})`,
      joueurId: cibleId,
      pseudo: pseudoCanon,
      place: placeNum,
      points: pointsNum,
    });

    setEnregistrement(false);

    if (ok) {
      setMessage(`Enregistré : ${pseudoCanon} (${pointsNum} pts, #${placeNum}).`);
      setPlace("1");
      setPoints("100");
      setSaisieOuverte(false);
    } else {
      setMessage("Échec de l'enregistrement Interclub.");
    }
  };

  const gererSuppression = async (dateEpreuve: string, cibleJoueurId: string) => {
    const cle = `${dateEpreuve}-${cibleJoueurId}`;
    if (suppressionCle) return;
    setSuppressionCle(cle);
    setMessage(null);
    try {
      const res = await onSupprimer(dateEpreuve, cibleJoueurId);
      if (res === false) {
        setMessage("Échec de la suppression Interclub.");
      } else {
        setMessage("Résultat Interclub supprimé.");
      }
    } finally {
      setSuppressionCle(null);
    }
  };

  return (
    <div className="space-y-3 text-xs text-sky-50">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/35 bg-[#103D78]/90 p-3">
        <div>
          <h3 className="text-sm font-extrabold text-amber-200">Classement général Interclub</h3>
          <p className="text-[11px] text-sky-200">
            {classementPrincipal.length} joueur(s) classé(s) • {joueursClub.length} joueur(s) disponible(s)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAfficherDetailManches((v) => !v)}
            className="rounded-xl border border-sky-300/35 bg-[#0A264E] px-3 py-1.5 font-bold text-sky-100 hover:brightness-110"
          >
            {afficherDetailManches ? "Masquer détail" : "Détail manches"}
          </button>
          {isBureau && (
            <button
              type="button"
              onClick={() => setSaisieOuverte((v) => !v)}
              className="rounded-xl bg-amber-300 px-3.5 py-1.5 font-black text-slate-950 hover:bg-amber-200"
            >
              {saisieOuverte ? "Fermer" : "Saisie"}
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-sky-300/35 bg-[#0A264E] px-3 py-2 text-sky-100">
          {message}
        </div>
      )}

      {isBureau && saisieOuverte && (
        <form
          onSubmit={validerSaisie}
          className="space-y-2.5 rounded-2xl border border-amber-300/45 bg-[#103D78]/95 p-4 shadow-xl"
        >
          <p className="text-sm font-extrabold text-amber-200">
            Saisie d&apos;un résultat de manche Interclub
          </p>

          <div className="flex flex-wrap gap-1.5">
            {MANCHES_INTERCLUB.map((m) => (
              <button
                key={m.date}
                type="button"
                onClick={() => {
                  setDateManche(m.date);
                  setMancheLabel(m.label);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  dateManche === m.date
                    ? "bg-amber-300 text-slate-950"
                    : "border border-sky-300/30 bg-[#0A264E] text-sky-100"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[11px] text-sky-200">Date de la manche</span>
              <input
                type="date"
                value={dateManche}
                onChange={(e) => setDateManche(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-sky-200">Nom de la manche</span>
              <input
                type="text"
                value={mancheLabel}
                onChange={(e) => setMancheLabel(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-white"
              />
            </label>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[11px] text-sky-200">Joueur ({joueursClub.length} du club)</span>
              <select
                value={joueurId}
                onChange={(e) => setJoueurId(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-white"
              >
                {joueursClub.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.pseudo}
                    {j.identite ? ` (${j.identite})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-sky-200">Place</span>
              <input
                type="number"
                min={1}
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-sky-200">Points</span>
              <input
                type="text"
                inputMode="decimal"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={enregistrement}
            className="w-full rounded-xl bg-emerald-400 py-2.5 font-black text-slate-950 hover:bg-emerald-300 disabled:opacity-60"
          >
            {enregistrement ? "Enregistrement..." : "Valider la saisie"}
          </button>
        </form>
      )}

      {afficherDetailManches ? (
        <div className="space-y-1.5">
          {detailManches.length === 0 ? (
            <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center text-sky-200">
              Aucun résultat de manche enregistré.
            </div>
          ) : (
            detailManches.map((r) => {
              const cle = `${r.dateEpreuve}-${r.joueurId}`;
              return (
                <div
                  key={cle}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300/25 bg-[#0F3A73]/90 px-4 py-2.5"
                >
                  <div>
                    <span className="font-bold text-white">{r.pseudo}</span>
                    <span className="ml-2 text-[11px] text-sky-200">
                      {r.epreuveLabel} ({r.dateEpreuve}) • #{r.place}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-black text-emerald-300">{r.points} pts</span>
                    {isBureau && (
                      <button
                        type="button"
                        disabled={suppressionCle === cle}
                        onClick={() => void gererSuppression(r.dateEpreuve, r.joueurId)}
                        className="rounded-lg border border-rose-400/50 bg-rose-950/60 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-900/60 disabled:opacity-50"
                      >
                        {suppressionCle === cle ? "..." : "Suppr."}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {classementPrincipal.length === 0 ? (
            <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center text-sky-200">
              Aucun joueur n&apos;a encore de point enregistré sur l&apos;Interclub.
            </div>
          ) : (
            classementPrincipal.map((j, idx) => (
              <div
                key={`${j.joueurId}-${j.pseudo}`}
                className="flex items-center justify-between rounded-2xl border border-sky-300/25 bg-[#0F3A73]/90 px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 font-black text-amber-200">#{idx + 1}</span>
                  <span className="font-bold text-white">{j.pseudo}</span>
                  <span className="text-[11px] text-sky-300">
                    ({j.nbManches} manche{j.nbManches > 1 ? "s" : ""} • best #{j.meilleurePlace})
                  </span>
                </div>
                <span className="font-black text-emerald-300">{j.pointsTotal} pts</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
