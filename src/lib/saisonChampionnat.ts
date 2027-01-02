export type MoisSaison =
  | "sept"
  | "oct"
  | "nov"
  | "dec"
  | "janv"
  | "fevr"
  | "mars"
  | "avr"
  | "mai"
  | "juin";

export const MOIS_SAISON: { key: MoisSaison; label: string; colonne: string }[] = [
  { key: "sept", label: "Sept.", colonne: "points_sept" },
  { key: "oct", label: "Oct.", colonne: "points_oct" },
  { key: "nov", label: "Nov.", colonne: "points_nov" },
  { key: "dec", label: "Déc.", colonne: "points_dec" },
  { key: "janv", label: "Janv.", colonne: "points_janv" },
  { key: "fevr", label: "Févr.", colonne: "points_fevr" },
  { key: "mars", label: "Mars", colonne: "points_mars" },
  { key: "avr", label: "Avr.", colonne: "points_avr" },
  { key: "mai", label: "Mai", colonne: "points_mai" },
  { key: "juin", label: "Juin", colonne: "points_juin" },
];

/**
 * Saison sportive de septembre à juin :
 * - Sept. à Déc. (mois >= 9) -> "AAAA-(AAAA+1)"
 * - Janv. à Août (mois < 9)  -> "(AAAA-1)-AAAA"
 */
export function getSaisonCourante(date = new Date()): string {
  const annee = date.getFullYear();
  const mois = date.getMonth() + 1;
  return mois >= 9 ? `${annee}-${annee + 1}` : `${annee - 1}-${annee}`;
}

export function calculerTotalSaison(points: Record<MoisSaison, number>): number {
  return MOIS_SAISON.reduce((sum, m) => sum + (Number(points[m.key]) || 0), 0);
}
