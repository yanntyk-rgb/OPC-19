export type MoisJeudi = "sept" | "oct" | "nov" | "dec";

export interface JoueurJeudiLive {
  id: string;
  pseudo: string;
  statut: "actif" | "elimine";
  ordreElimination?: number;
}

export function prochainJeudiIsoParis(reference: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(reference);

  const year = Number(parts.find((p) => p.type === "year")?.value ?? "2026");
  const month = Number(parts.find((p) => p.type === "month")?.value ?? "1");
  const day = Number(parts.find((p) => p.type === "day")?.value ?? "1");
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Thu";

  const mapJour: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const jourActuel = mapJour[weekday] ?? 4;
  const deltaJours = (4 - jourActuel + 7) % 7;

  const dt = new Date(Date.UTC(year, month - 1, day + deltaJours));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dateProchainJeudiFormatee(date: Date = new Date()): string {
  const iso = prochainJeudiIsoParis(date);
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function moisJeudiDepuisIso(isoDate: string): MoisJeudi {
  const mois = Number(isoDate.split("-")[1]);
  if (mois === 9) return "sept";
  if (mois === 10) return "oct";
  if (mois === 11) return "nov";
  return "dec";
}

export function trierClassementJour(joueurs: JoueurJeudiLive[]): JoueurJeudiLive[] {
  const actifs = joueurs.filter((j) => j.statut === "actif");
  const elimines = joueurs
    .filter((j) => j.statut === "elimine")
    .sort((a, b) => (b.ordreElimination ?? 0) - (a.ordreElimination ?? 0));

  return [...actifs, ...elimines];
}

export function calculerPointsSoiree(
  joueurs: JoueurJeudiLive[]
): Record<string, number> {
  const classement = trierClassementJour(joueurs);
  const actifs = joueurs.filter((j) => j.statut === "actif");
  const vainqueurId = actifs.length === 1 ? actifs[0].id : null;

  const gains: Record<string, number> = {};
  classement.forEach((joueur, index) => {
    if (joueur.statut === "elimine") {
      if (index === 1) gains[joueur.id] = 10;
      else if (index === 2) gains[joueur.id] = 8;
      else gains[joueur.id] = 5;
    } else if (vainqueurId === joueur.id) {
      gains[joueur.id] = 15;
    } else {
      gains[joueur.id] = 5;
    }
  });
  return gains;
}
