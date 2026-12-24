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
    lignes: [],
  },
  {
    etape: 2,
    titre: "INTERCLUB - ÉTAPE 2 - OPC",
    dateIso: "2026-11-29",
    dateLibelle: "Dimanche 29 novembre 2026",
    clubHoteCode: "OPC",
    clubHoteNom: "Officiel Poker Club",
    sousTitre: "Étape 2 • Dimanche 29 novembre 2026 • Club hôte : Officiel Poker Club (OPC)",
    lignes: [],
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
