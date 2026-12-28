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
      const cle = (r.pseudo || r.joueurId).trim().toLowerCase();
      const courant = map.get(cle);
      if (!courant) {
        map.set(cle, {
          joueurId: r.joueurId,
          pseudo: r.pseudo,
          pointsTotal: r.points,
          nbManches: 1,
          meilleurePlace: r.place,
        });
      } else {
        courant.pointsTotal = Math.round((courant.pointsTotal + r.points) * 100) / 100;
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

    const cibleId = joueurId || joueursClub[0]?.id;
    if (!cibleId || !dateManche) return;

    const joueur = joueursClub.find((j) => j.id === cibleId);
    setEnregistrement(true);
    const ok = await onEnregistrer({
      dateEpreuve: dateManche,
      epreuveLabel: mancheLabel.trim() || `Manche Interclub (${dateManche})`,
      joueurId: cibleId,
      pseudo: joueur?.pseudo || "Membre",
      place: Math.max(1, Number(place) || 1),
      points: parsePoints(points),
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
                  set
