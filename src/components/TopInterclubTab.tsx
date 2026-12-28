import { useMemo, useState, type FormEvent } from "react";
import type { ResultatInterclub } from "../lib/interclubSync";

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
  onSupprimer: (dateEpreuve: string, joueurId: string) => Promise<void>;
}

const DATES_MANCHES_SUGGEREES = [
  { date: "2026-10-25", label: "Manche 1 — Brive" },
  { date: "2026-11-29", label: "Manche 2 — OPC" },
  { date: "2027-01-10", label: "Manche 3 — Meyssac" },
  { date: "2027-02-21", label: "Manche 4 — Les Lotois" },
];

export function TopInterclubTab({
  isBureau,
  joueursClub,
  resultats,
  onEnregistrer,
  onSupprimer,
}: TopInterclubTabProps) {
  const [dateEpreuve, setDateEpreuve] = useState("2026-11-29");
  const [epreuveLabel, setEpreuveLabel] = useState("Manche 2 — OPC");
  const [joueurId, setJoueurId] = useState(() => joueursClub[0]?.id ?? "");
  const [place, setPlace] = useState("1");
  const [points, setPoints] = useState("100");
  const [vue, setVue] = useState<"epreuve" | "compile">("epreuve");
  const [filtreDate, setFiltreDate] = useState<string>("toutes");
  const [enregistrement, setEnregistrement] = useState(false);

  const datesDisponibles = useMemo(() => {
    const set = new Set<string>(resultats.map((r) => r.dateEpreuve));
    if (dateEpreuve) set.add(dateEpreuve);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [resultats, dateEpreuve]);

  const dateActiveFiltre = filtreDate === "toutes" ? dateEpreuve : filtreDate;

  const resultatsEpreuve = useMemo(
    () =>
      resultats
        .filter((r) => (filtreDate === "toutes" ? true : r.dateEpreuve === dateActiveFiltre))
        .sort((a, b) =>
          a.dateEpreuve !== b.dateEpreuve
            ? b.dateEpreuve.localeCompare(a.dateEpreuve)
            : a.place - b.place,
        ),
    [resultats, filtreDate, dateActiveFiltre],
  );

  const classementCompile = useMemo(() => {
    const map = new Map<
      string,
      {
        joueurId: string;
        pseudo: string;
        pointsTotal: number;
        nbEpreuves: number;
        meilleurePlace: number;
      }
    >();

    for (const r of resultats) {
      const courant = map.get(r.joueurId);
      if (!courant) {
        map.set(r.joueurId, {
          joueurId: r.joueurId,
          pseudo: r.pseudo,
          pointsTotal: r.points,
          nbEpreuves: 1,
          meilleurePlace: r.place,
        });
      } else {
        courant.pointsTotal += r.points;
        courant.nbEpreuves += 1;
        courant.meilleurePlace = Math.min(courant.meilleurePlace, r.place);
        if (r.pseudo) courant.pseudo = r.pseudo;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.pointsTotal - a.pointsTotal || a.meilleurePlace - b.meilleurePlace,
    );
  }, [resultats]);

  const soumettre = async (e: FormEvent) => {
    e.preventDefault();
    if (!isBureau) return;
    const cibleId = joueurId || joueursClub[0]?.id;
    if (!cibleId || !dateEpreuve) return;

    const joueur = joueursClub.find((j) => j.id === cibleId);
    const placeNum = Math.max(1, Number(place) || 1);
    const pointsNum = Number(points) || 0;

    setEnregistrement(true);
    const ok = await onEnregistrer({
      dateEpreuve,
      epreuveLabel: epreuveLabel.trim() || `Interclub ${dateEpreuve}`,
      joueurId: cibleId,
      pseudo: joueur?.pseudo || "Membre",
      place: placeNum,
      points: pointsNum,
    });
    setEnregistrement(false);

    if (ok) {
      setFiltreDate(dateEpreuve);
      setVue("epreuve");
    }
  };

  return (
    <div className="space-y-3 text-xs text-sky-50">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-200/35 bg-[#103D78]/90 p-3">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setVue("epreuve")}
            className={`rounded-xl px-3 py-1.5 font-extrabold transition ${
              vue === "epreuve"
                ? "bg-amber-300 text-slate-950"
                : "border border-sky-300/30 bg-[#0A264E] text-sky-100"
            }`}
          >
            Par épreuve
          </button>
          <button
            type="button"
            onClick={() => setVue("compile")}
            className={`rounded-xl px-3 py-1.5 font-extrabold transition ${
              vue === "compile"
                ? "bg-amber-300 text-slate-950"
                : "border border-sky-300/30 bg-[#0A264E] text-sky-100"
            }`}
          >
            Compilé championnat
          </button>
        </div>
        <span className="text-[11px] text-sky-200">{resultats.length} saisie(s)</span>
      </div>

      {isBureau && (
        <form
          onSubmit={soumettre}
          className="space-y-2.5 rounded-2xl border border-amber-300/40 bg-[#103D78]/92 p-4 shadow-lg"
        >
          <p className="text-sm font-extrabold text-amber-200">
            Saisir / enregistrer un résultat Interclub
          </p>

          <div className="flex flex-wrap gap-1.5">
            {DATES_MANCHES_SUGGEREES.map((m) => (
              <button
                key={m.date}
                type="button"
                onClick={() => {
                  setDateEpreuve(m.date);
                  setEpreuveLabel(m.label);
                }}
                className="rounded-full border border-sky-300/30 bg-[#0A264E] px-2.5 py-1 text-[10px] font-bold text-sky-100 hover:border-amber-300"
              >
                {m.date} • {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">Date épreuve</span>
              <input
                type="date"
                required
                value={dateEpreuve}
                onChange={(e) => setDateEpreuve(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">Intitulé épreuve</span>
              <input
                type="text"
                value={epreuveLabel}
                onChange={(e) => setEpreuveLabel(e.target.value)}
                placeholder="Ex. Manche 2 — OPC"
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="space-y-1 sm:col-span-1">
              <span className="text-[10px] text-sky-200">Joueur du club</span>
              <select
                value={joueurId || joueursClub[0]?.id || ""}
                onChange={(e) => setJoueurId(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-2.5 py-2 text-xs text-white"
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
              <span className="text-[10px] text-sky-200">Place réalisée</span>
              <input
                type="number"
                min={1}
                required
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">Points acquis</span>
              <input
                type="number"
                required
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={enregistrement || joueursClub.length === 0}
            className="w-full rounded-xl bg-amber-300 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-200 disabled:opacity-60"
          >
            {enregistrement ? "Enregistrement..." : "Enregistrer dans Top → Interclub"}
          </button>
        </form>
      )}

      {vue === "epreuve" ? (
        <div className="space-y-2 rounded-2xl border border-sky-200/30 bg-[#103D78]/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-amber-200">Classement par épreuve</h3>
            <select
              value={filtreDate}
              onChange={(e) => setFiltreDate(e.target.value)}
              className="rounded-lg border border-sky-300/30 bg-[#0A264E] px-2.5 py-1 text-xs text-white"
            >
              <option value="toutes">Toutes les dates</option>
              {datesDisponibles.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {resultatsEpreuve.length === 0 ? (
            <p className="text-sky-200">Aucun résultat enregistré pour cette sélection.</p>
          ) : (
            <div className="divide-y divide-sky-300/15 rounded-xl border border-sky-300/25 bg-[#0A264E]/85">
              {resultatsEpreuve.map((r) => (
                <div
                  key={`${r.dateEpreuve}-${r.joueurId}`}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <div>
                    <p className="font-bold text-white">
                      #{r.place} • {r.pseudo}
                    </p>
                    <p className="text-[10px] text-sky-300">
                      {r.dateEpreuve} — {r.epreuveLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-amber-300/20 px-2.5 py-1 font-black text-amber-200">
                      {r.points} pts
                    </span>
                    {isBureau && (
                      <button
                        type="button"
                        onClick={() => onSupprimer(r.dateEpreuve, r.joueurId)}
                        className="rounded-lg bg-rose-500/30 px-2 py-1 text-[10px] font-bold text-rose-100 hover:bg-rose-500/45"
                      >
                        Suppr.
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2 rounded-2xl border border-sky-200/30 bg-[#103D78]/90 p-4">
          <h3 className="text-sm font-extrabold text-amber-200">
            Classement compilé — Championnat Interclub
          </h3>
          {classementCompile.length === 0 ? (
            <p className="text-sky-200">Aucune donnée compilée pour le moment.</p>
          ) : (
            <div className="divide-y divide-sky-300/15 rounded-xl border border-sky-300/25 bg-[#0A264E]/85">
              {classementCompile.map((ligne, idx) => (
                <div
                  key={ligne.joueurId}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <div>
                    <p className="font-bold text-white">
                      #{idx + 1} • {ligne.pseudo}
                    </p>
                    <p className="text-[10px] text-sky-300">
                      {ligne.nbEpreuves} épreuve(s) • Meilleure place : #{ligne.meilleurePlace}
                    </p>
                  </div>
                  <span className="rounded-lg bg-emerald-400/20 px-2.5 py-1 font-black text-emerald-200">
                    {ligne.pointsTotal} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
