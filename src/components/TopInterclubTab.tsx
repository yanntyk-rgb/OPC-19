import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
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

const MANCHES_INTERCLUB = [
  { date: "2026-10-25", label: "Manche 1 — Brive" },
  { date: "2026-11-29", label: "Manche 2 — OPC" },
  { date: "2027-01-10", label: "Manche 3 — Meyssac" },
  { date: "2027-02-21", label: "Manche 4 — Les Lotois" },
];

function normaliserCle(valeur: string): string {
  return valeur.toLowerCase().replace(/[._\s-]/g, "").trim();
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
  const [joueursFusionnes, setJoueursFusionnes] = useState<JoueurClubOption[]>(joueursClub);

  const [dateManche, setDateManche] = useState("2026-11-29");
  const [mancheLabel, setMancheLabel] = useState("Manche 2 — OPC");
  const [joueurId, setJoueurId] = useState(() => joueursClub[0]?.id ?? "");
  const [place, setPlace] = useState("1");
  const [points, setPoints] = useState("100");
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    let actif = true;

    const chargerListeComplete = async () => {
      const [jeudiRes, gachetteRes] = await Promise.all([
        supabase.from("classement_jeudi").select("pseudo"),
        supabase.from("gachette_classement").select("pseudo"),
      ]);

      if (!actif) return;

      const map = new Map<string, JoueurClubOption>();
      for (const j of joueursClub) {
        const pseudo = j.pseudo.trim();
        if (!pseudo) continue;
        map.set(normaliserCle(pseudo), { ...j, pseudo });
      }

      for (const row of Array.isArray(jeudiRes.data) ? jeudiRes.data : []) {
        const pseudo = String((row as { pseudo?: unknown }).pseudo ?? "").trim();
        if (!pseudo) continue;
        const cle = normaliserCle(pseudo);
        if (!map.has(cle)) {
          map.set(cle, { id: `club-${cle}`, pseudo });
        }
      }

      for (const row of Array.isArray(gachetteRes.data) ? gachetteRes.data : []) {
        const pseudo = String((row as { pseudo?: unknown }).pseudo ?? "").trim();
        if (!pseudo) continue;
        const cle = normaliserCle(pseudo);
        if (!map.has(cle)) {
          map.set(cle, { id: `club-${cle}`, pseudo });
        }
      }

      const tri = Array.from(map.values()).sort((a, b) =>
        a.pseudo.localeCompare(b.pseudo, "fr", { sensitivity: "base" }),
      );
      setJoueursFusionnes(tri);
      if (tri[0]) {
        setJoueurId((prev) => (prev && tri.some((x) => x.id === prev) ? prev : tri[0].id));
      }
    };

    void chargerListeComplete();
    return () => {
      actif = false;
    };
  }, [joueursClub]);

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
      const courant = map.get(r.joueurId);
      if (!courant) {
        map.set(r.joueurId, {
          joueurId: r.joueurId,
          pseudo: r.pseudo,
          pointsTotal: r.points,
          nbManches: 1,
          meilleurePlace: r.place,
        });
      } else {
        courant.pointsTotal += r.points;
        courant.nbManches += 1;
        courant.meilleurePlace = Math.min(courant.meilleurePlace, r.place);
        if (r.pseudo) courant.pseudo = r.pseudo;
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
    if (!isBureau) return;

    const cibleId = joueurId || joueursFusionnes[0]?.id;
    if (!cibleId || !dateManche) return;

    const joueur = joueursFusionnes.find((j) => j.id === cibleId);
    setEnregistrement(true);
    const ok = await onEnregistrer({
      dateEpreuve: dateManche,
      epreuveLabel: mancheLabel.trim() || `Manche Interclub (${dateManche})`,
      joueurId: cibleId,
      pseudo: joueur?.pseudo || "Membre",
      place: Math.max(1, Number(place) || 1),
      points: Number(points) || 0,
    });
    setEnregistrement(false);

    if (ok) {
      setSaisieOuverte(false);
    }
  };

  return (
    <div className="space-y-3 text-xs text-sky-50">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/35 bg-[#103D78]/90 p-3">
        <div>
          <h3 className="text-sm font-extrabold text-amber-200">Classement général Interclub</h3>
          <p className="text-[11px] text-sky-200">
            {classementPrincipal.length} joueur(s) classé(s) • {joueursFusionnes.length} joueur(s)
            disponible(s)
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

      {isBureau && saisieOuverte && (
        <form
          onSubmit={validerSaisie}
          className="space-y-2.5 rounded-2xl border border-amber-300/45 bg-[#103D78]/95 p-4 shadow-xl"
        >
          <p className="text-sm font-extrabold text-amber-200">
            Saisie d'un résultat de manche Interclub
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
                className="rounded-full border border-sky-300/30 bg-[#0A264E] px-2.5 py-1 text-[10px] font-bold text-sky-100 hover:border-amber-300"
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">Date de la manche</span>
              <input
                type="date"
                required
                value={dateManche}
                onChange={(e) => setDateManche(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">Nom de la manche</span>
              <input
                type="text"
                required
                value={mancheLabel}
                onChange={(e) => setMancheLabel(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">
                Joueur ({joueursFusionnes.length} du club)
              </span>
              <select
                value={joueurId || joueursFusionnes[0]?.id || ""}
                onChange={(e) => setJoueurId(e.target.value)}
                className="w-full rounded-xl border border-sky-300/30 bg-[#0A264E] px-2.5 py-2 text-xs text-white"
              >
                {joueursFusionnes.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.pseudo}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-sky-200">Place</span>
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
              <span className="text-[10px] text-sky-200">Points</span>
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
            disabled={enregistrement || joueursFusionnes.length === 0}
            className="w-full rounded-xl bg-emerald-400 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-300 disabled:opacity-60"
          >
            {enregistrement ? "Validation..." : "Valider la saisie"}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-sky-200/30 bg-[#103D78]/90">
        {classementPrincipal.length === 0 ? (
          <p className="p-4 text-center text-sky-200">
            Aucun joueur n'a encore de point enregistré sur l'Interclub.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A264E] text-sky-200">
              <tr>
                <th className="px-3 py-2">Rang</th>
                <th className="px-3 py-2">Joueur</th>
                <th className="px-2 py-2 text-center">Manches</th>
                <th className="px-2 py-2 text-center">Meilleure</th>
                <th className="px-3 py-2 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-300/15">
              {classementPrincipal.map((ligne, idx) => (
                <tr key={ligne.joueurId} className="bg-[#0D3366]/70">
                  <td className="px-3 py-2 font-black text-amber-200">#{idx + 1}</td>
                  <td className="px-3 py-2 font-bold text-white">{ligne.pseudo}</td>
                  <td className="px-2 py-2 text-center text-sky-200">{ligne.nbManches}</td>
                  <td className="px-2 py-2 text-center text-sky-200">#{ligne.meilleurePlace}</td>
                  <td className="px-3 py-2 text-right font-black text-emerald-300">
                    {ligne.pointsTotal} pts
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {afficherDetailManches && (
        <div className="space-y-2 rounded-2xl border border-sky-200/30 bg-[#103D78]/90 p-4">
          <h4 className="font-extrabold text-amber-200">Détail des saisies par manche</h4>
          {detailManches.length === 0 ? (
            <p className="text-sky-200">Aucune saisie enregistrée.</p>
          ) : (
            <div className="divide-y divide-sky-300/15 rounded-xl border border-sky-300/25 bg-[#0A264E]/85">
              {detailManches.map((r) => (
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
                    <span className="rounded bg-amber-300/20 px-2 py-0.5 font-black text-amber-200">
                      {r.points} pts
                    </span>
                    {isBureau && (
                      <button
                        type="button"
                        onClick={() => onSupprimer(r.dateEpreuve, r.joueurId)}
                        className="rounded bg-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-100 hover:bg-rose-500/45"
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
      )}
    </div>
  );
}
