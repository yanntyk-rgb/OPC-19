export type StatutGachette = "Actif" | "Non joué" | "Éliminé";

export interface MancheGachette {
  date: string; // YYYY-MM-DD
  joueur: string;
  cave: number; // max 5000
  resultatNet: number; // + gain, - perte
}

export interface LigneClassementGachette {
  rang: number;
  joueur: string;
  stackInitial: number;
  manches: number;
  cavesCumulees: number;
  resultatCumule: number;
  stackRestant: number;
  moyenneParManche: number;
  meilleurResultat: number | null;
  t1Resultat: number;
  t2Resultat: number;
  t3Resultat: number;
  t4Resultat: number;
  statut: StatutGachette;
}

export const STACK_INITIAL_GACHETTE = 20000;
export const CAVE_MAX_GACHETTE = 5000;

export const JOUEURS_GACHETTE: string[] = [
  "Yaja_Riggs",
  "Imulus",
  "Brendon",
  "Sistou",
  "Shooter",
  "Carole",
  "Charly",
  "Chris C",
  "Belette",
  "Daffy",
  "Kiki",
  "Narco",
  "Kiwii",
  "Louito",
  "Marius",
  "Mteenono",
  "Macfly",
  "Papillon",
  "Vincent",
  "Yaka",
  "Youss",
  "Yohan",
  "clement",
];

export const MANCHES_GACHETTE_INIT: MancheGachette[] = [
  { date: "2026-11-12", joueur: "Brendon", cave: 5000, resultatNet: 0 },
  { date: "2026-11-12", joueur: "Chris C", cave: 5000, resultatNet: 0 },
  { date: "2026-11-12", joueur: "Narco", cave: 5000, resultatNet: 20000 },
  { date: "2026-11-12", joueur: "clement", cave: 5000, resultatNet: 0 },
];

function getTrimestreSaison(dateIso: string): 1 | 2 | 3 | 4 {
  const mois = Number(dateIso.slice(5, 7)); // 01..12
  if (mois >= 10 && mois <= 12) return 1; // T1 oct-déc
  if (mois >= 1 && mois <= 3) return 2;   // T2 janv-mars
  if (mois >= 4 && mois <= 6) return 3;   // T3 avr-juin
  return 4;                               // T4 juil-sept
}

export function calculerClassementGachette(
  joueurs: string[] = JOUEURS_GACHETTE,
  manches: MancheGachette[] = MANCHES_GACHETTE_INIT
): LigneClassementGachette[] {
  const base = joueurs.map((joueur) => {
    const lignes = manches.filter((m) => m.joueur === joueur);
    const nbManches = lignes.length;
    const cavesCumulees = lignes.reduce((acc, m) => acc + m.cave, 0);
    const resultatCumule = lignes.reduce((acc, m) => acc + m.resultatNet, 0);
    const stackRestant = Math.max(0, STACK_INITIAL_GACHETTE + resultatCumule);

    const trimestres = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const m of lignes) {
      trimestres[getTrimestreSaison(m.date)] += m.resultatNet;
    }

    const meilleurResultat =
      nbManches > 0 ? Math.max(...lignes.map((m) => m.resultatNet)) : null;

    const statut: StatutGachette =
      stackRestant <= 0 ? "Éliminé" : nbManches > 0 ? "Actif" : "Non joué";

    return {
      rang: 0,
      joueur,
      stackInitial: STACK_INITIAL_GACHETTE,
      manches: nbManches,
      cavesCumulees,
      resultatCumule,
      stackRestant,
      moyenneParManche: nbManches > 0 ? Math.round(resultatCumule / nbManches) : 0,
      meilleurResultat,
      t1Resultat: trimestres[1],
      t2Resultat: trimestres[2],
      t3Resultat: trimestres[3],
      t4Resultat: trimestres[4],
      statut,
    };
  });

  base.sort((a, b) => {
    if (b.stackRestant !== a.stackRestant) return b.stackRestant - a.stackRestant;
    if (b.resultatCumule !== a.resultatCumule) return b.resultatCumule - a.resultatCumule;
    return a.joueur.localeCompare(b.joueur, "fr");
  });

  let rangCourant = 1;
  return base.map((item, idx) => {
    if (idx > 0) {
      const prev = base[idx - 1];
      if (
        item.stackRestant !== prev.stackRestant ||
        item.resultatCumule !== prev.resultatCumule
      ) {
        rangCourant = idx + 1;
      }
    }
    return { ...item, rang: rangCourant };
  });
}