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

export function getSaisonCourante(date = new Date()): string {
  const annee = date.getFullYear();
  const mois = date.getMonth() + 1; // 1..12
  return mois >= 9 ? `${annee}-${annee + 1}` : `${annee - 1}-${annee}`;
}

export function getMoisSaisonActuel(date = new Date()): MoisSaison {
  const mois = date.getMonth() + 1;
  switch (mois) {
    case 9:
      return "sept";
    case 10:
      return "oct";
    case 11:
      return "nov";
    case 12:
      return "dec";
    case 1:
      return "janv";
    case 2:
      return "fevr";
    case 3:
      return "mars";
    case 4:
      return "avr";
    case 5:
      return "mai";
    case 6:
      return "juin";
    default:
      return "sept";
  }
}

export function calculerTotalSaison(pointsParMois: Record<MoisSaison, number>): number {
  return MOIS_SAISON.reduce((acc, m) => acc + (Number(pointsParMois[m.key]) || 0), 0);
}
