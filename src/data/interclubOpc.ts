export interface LigneInterclub {
  position: number;
  joueur: string;
  club?: string;
  equipe?: string;
  gain: number;
  points?: number;
  ko?: number;
}

export interface EtapeInterclub {
  etape: number;
  titre: string;
  dateIso: string;
  dateLibelle: string;
  clubHoteCode: string;
  clubHoteNom: string;
  sousTitre: string;
  lignes: LigneInterclub[];
}

export const CLUBS_INTERCLUB_2026_27 = [
  "19PokerClub",
  "Hold'em Poker Club Limousin",
  "Les Lotois",
  "Officiel Poker Club",
] as const;

export const CALENDRIER_INTERCLUB_2026_27: EtapeInterclub[] = [
  {
    etape: 1,
    titre: "INTERCLUB - ÉTAPE 1 - 19PKR.C",
    dateIso: "2026-10-25",
    dateLibelle: "Dimanche 25 octobre 2026",
    clubHoteCode: "19PKR.C",
    clubHoteNom: "19PokerClub",
    sousTitre: "Étape 1 • Dimanche 25 octobre 2026 • Club hôte : 19PokerClub (19PKR.C)",
    lignes: [
      { position: 1, joueur: "Jean pierre", gain: 333.31 },
      { position: 2, joueur: "Olivier duc", gain: 233.97 },
      { position: 3, joueur: "Christophe", gain: 94.58 },
      { position: 4, joueur: "Sébastien I", gain: 102.81 },
      { position: 5, joueur: "Alexandre", gain: 73.82 },
      { position: 6, joueur: "Xavier Stric", gain: 53.98 },
      { position: 7, joueur: "Anton Sista", gain: 56.66 },
      { position: 8, joueur: "Thomas Ch", gain: 50.99 },
      { position: 9, joueur: "Emilien Lau", gain: 46.45 },
      { position: 10, joueur: "Mélanie Ba", gain: 77.73 },
      { position: 11, joueur: "Patrick Mo", gain: 24.62 },
      { position: 12, joueur: "Cat_woma", gain: 36.98 },
      { position: 13, joueur: "Louis-Edwi", gain: 24.72 },
      { position: 14, joueur: "Emilie Brur", gain: 17.75 },
      { position: 15, joueur: "Xavier Bizo", gain: 31.02 },
      { position: 16, joueur: "Éric Rigond", gain: 29.49 },
      { position: 17, joueur: "Vivien Bley", gain: 13.13 },
      { position: 18, joueur: "Damien La", gain: 11.9 },
      { position: 19, joueur: "Kylian Guyı", gain: 15.8 },
      { position: 20, joueur: "Youss Yous", gain: 14.8 },
      { position: 21, joueur: "Thibaut BC", gain: 13.89 },
      { position: 22, joueur: "Kévin Zwar", gain: 8.06 },
      { position: 23, joueur: "Mymy", gain: 7.3 },
      { position: 24, joueur: "Jean pierre", gain: 6.59 },
      { position: 25, joueur: "Nicolas Kay", gain: 5.95 },
      { position: 26, joueur: "Thierry Ter", gain: 5.34 },
      { position: 27, joueur: "Godinho N", gain: 4.78 },
      { position: 28, joueur: "Yohan Tou", gain: 4.26 },
      { position: 29, joueur: "yann Prade", gain: 3.78 },
      { position: 30, joueur: "Bloody Fish", gain: 3.32 },
      { position: 31, joueur: "Olivier Duc", gain: 2.9 },
      { position: 32, joueur: "Damien Ga", gain: 2.49 },
      { position: 33, joueur: "Sary Sou", gain: 2.12 },
      { position: 34, joueur: "Jean Patric", gain: 6.76 },
      { position: 35, joueur: "Rémi Frauz", gain: 1.43 },
      { position: 36, joueur: "Christophe", gain: 1.11 },
      { position: 37, joueur: "Tony Tony", gain: 0.81 },
      { position: 38, joueur: "No Mercy", gain: 0.53 },
      { position: 39, joueur: "Yoan Ayma", gain: 0.26 },
      { position: 40, joueur: "Nono Nono", gain: 0 },
    ],
  },
  {
    etape: 2,
    titre: "INTERCLUB - ÉTAPE 2 - OPC",
    dateIso: "2026-11-29",
    dateLibelle: "Dimanche 29 novembre 2026",
    clubHoteCode: "OPC",
    clubHoteNom: "Officiel Poker Club",
    sousTitre: "Étape 2 • Dimanche 29 novembre 2026 • Club hôte : Officiel Poker Club (OPC)",
    lignes: [
      { position: 1, joueur: "Vivien Bley", gain: 333.31 },
      { position: 2, joueur: "Pierre LAVI", gain: 138.97 },
      { position: 3, joueur: "Vincent Va", gain: 219.58 },
      { position: 4, joueur: "Nicolas Kay", gain: 122.81 },
      { position: 5, joueur: "Mathieu Ci", gain: 88.82 },
      { position: 6, joueur: "Jean-Bapti", gain: 98.98 },
      { position: 7, joueur: "Jean-Pierre", gain: 46.66 },
      { position: 8, joueur: "Jean Patric", gain: 40.99 },
      { position: 9, joueur: "Valentin Tr", gain: 36.45 },
      { position: 10, joueur: "Thomas Ch", gain: 32.73 },
      { position: 11, joueur: "Jeremy Tho", gain: 24.62 },
      { position: 12, joueur: "Patrick Mo", gain: 26.98 },
      { position: 13, joueur: "Yohan Tou", gain: 34.72 },
      { position: 14, joueur: "Stéphane L", gain: 32.75 },
      { position: 15, joueur: "Sébastien I", gain: 16.02 },
      { position: 16, joueur: "Emilie Brur", gain: 14.49 },
      { position: 17, joueur: "Jean Philip", gain: 13.13 },
      { position: 18, joueur: "Alexandre", gain: 11.9 },
      { position: 19, joueur: "Christophe", gain: 10.8 },
      { position: 20, joueur: "Jerome Pe", gain: 14.8 },
      { position: 21, joueur: "Louis-Edwi", gain: 13.89 },
      { position: 22, joueur: "Mathieu La", gain: 13.06 },
      { position: 23, joueur: "Éric Rigond", gain: 12.3 },
      { position: 24, joueur: "Damien Ba", gain: 11.59 },
      { position: 25, joueur: "Omessad T", gain: 5.95 },
      { position: 26, joueur: "Fabien Bor", gain: 5.34 },
      { position: 27, joueur: "Gabriel Ma", gain: 4.78 },
      { position: 28, joueur: "Kylian Guyı", gain: 4.26 },
      { position: 29, joueur: "Anton Sista", gain: 3.78 },
      { position: 30, joueur: "Rémi Frauz", gain: 3.32 },
      { position: 31, joueur: "Olivier Duc", gain: 2.9 },
      { position: 32, joueur: "Jean pierre", gain: 2.49 },
      { position: 33, joueur: "Eric Dedieu", gain: 2.12 },
      { position: 34, joueur: "Simon Day", gain: 1.76 },
      { position: 35, joueur: "Emilien Lau", gain: 1.43 },
      { position: 36, joueur: "Thierry Ter", gain: 1.11 },
      { position: 37, joueur: "Yoan Ayma", gain: 0.81 },
      { position: 38, joueur: "Damien Ga", gain: 0.53 },
      { position: 39, joueur: "Jeremy Cha", gain: 0.26 },
      { position: 40, joueur: "Jean pierre", gain: 0 },
    ],
  },
  {
    etape: 3,
    titre: "INTERCLUB - ÉTAPE 3 - HPCL",
    dateIso: "2027-01-10",
    dateLibelle: "Dimanche 10 janvier 2027",
    clubHoteCode: "HPCL",
    clubHoteNom: "Hold'em Poker Club Limousin",
    sousTitre: "Étape 3 • Dimanche 10 janvier 2027 • Club hôte : Hold'em Poker Club Limousin (HPCL)",
    lignes: [],
  },
  {
    etape: 4,
    titre: "INTERCLUB - ÉTAPE 4 - LES LOTOIS",
    dateIso: "2027-02-28",
    dateLibelle: "Dimanche 28 février 2027",
    clubHoteCode: "LES LOTOIS",
    clubHoteNom: "Les Lotois",
    sousTitre: "Étape 4 • Dimanche 28 février 2027 • Club hôte : Les Lotois",
    lignes: [],
  },
];

export const INTERCLUB_ETAPES_INFO: Record<number, EtapeInterclub> = {
  0: CALENDRIER_INTERCLUB_2026_27[0],
  1: CALENDRIER_INTERCLUB_2026_27[0],
  2: CALENDRIER_INTERCLUB_2026_27[1],
  3: CALENDRIER_INTERCLUB_2026_27[2],
  4: CALENDRIER_INTERCLUB_2026_27[3],
};

export function estJoueurOpc(
  ligne: LigneInterclub | string | null | undefined,
  _extra?: unknown
): boolean {
  if (!ligne) return false;
  const texte =
    typeof ligne === "string"
      ? `${ligne} ${typeof _extra === "string" ? _extra : ""}`.toLowerCase()
      : `${ligne.club ?? ""} ${ligne.equipe ?? ""} ${ligne.joueur ?? ""}`.toLowerCase();
  return texte.includes("opc") || texte.includes("officiel poker club");
}

export const REGLES_INTERCLUB_2026_27 = {
  saison: "2026-27",
  principe:
    "4 étapes (tournoi unique par étape, tous clubs mélangés aux mêmes tables). Toutes les étapes comptent ; le titre revient au club avec le plus grand total.",
  joueursMaxParEtape: 10,
  joueursRetenusClub: 5,
  formulePointsIndividuels: "10 * (sqrt(p / f) * log(p / f))",
  baremeClub: [
    40, 40, 36, 32, 29, 27, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14,
    13, 12, 11, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5,
  ],
  pointsKo: {
    paliers: [
      { ko: 1, bonus: 5, cumul: 5 },
      { ko: 2, bonus: 10, cumul: 15 },
      { ko: 3, bonus: 15, cumul: 30 },
      { ko: 4, bonus: 20, cumul: 50 },
      { ko: 5, bonus: 25, cumul: 75 },
    ],
    auDela:
      "+25 pts par KO supplémentaire (individuel uniquement, sans impact sur le barème club).",
    condition:
      "KO comptabilisé uniquement si le joueur éliminant est désigné lors de la saisie.",
  },
  tableFinaleIndividuelle:
    "8 joueurs (les 2 meilleurs de chaque club au classement individuel après les 4 étapes).",
} as const;
