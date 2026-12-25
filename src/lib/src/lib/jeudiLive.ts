import { prochainJeudiIsoParis } from "./dateOpc";

export type MoisJeudi = "sept" | "oct" | "nov" | "dec";

export interface JoueurJeudiLive {
  id: string;
  pseudo: string;
  statut: "actif" | "elimine";
  ordreElimination?: number; // 1 = premier éliminé, plus grand = éliminé plus tard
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

/**
 * Trie les joueurs pour l'affichage du jour :
 * - joueurs encore en jeu en haut
 * - dernier survivant mis en avant quand il ne reste qu'un actif
 * - éliminés en bas (le dernier éliminé au plus haut des éliminés)
 */
export function trierClassementJour(joueurs: JoueurJeudiLive[]): JoueurJeudiLive[] {
  const actifs = joueurs.filter((j) => j.statut === "actif");
  const elimines = joueurs
    .filter((j) => j.statut === "elimine")
    .sort((a, b) => (b.ordreElimination ?? 0) - (a.ordreElimination ?? 0));

  return [...actifs, ...elimines];
}

/**
 * Barème simple de soirée :
 * - Vainqueur (dernier restant) : +15 pts
 * - 2e (dernier éliminé) : +10 pts
 * - 3e : +8 pts
 * - Autres : +5 pts
 */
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
