export type Role = "visiteur" | "membre" | "bureau";
export type Sexe = "Homme" | "Femme" | "Autre / Non précisé";
export type StatutAdherent =
  | "en_attente"
  | "actif"
  | "membre_honneur"
  | "exclu_temp"
  | "refuse"
  | "radie";

export type NiveauSanction =
  | "aucun"
  | "avertissement_1"
  | "avertissement_2"
  | "exclusion_definitive";

export interface Membre {
  id: string;
  prenom: string;
  nom: string;
  pseudo: string;
  age: number;
  sexe: Sexe;
  telephone: string;
  email: string;
  photoUrl?: string;
  role: "membre" | "bureau";
  statut: StatutAdherent;
  sanction: NiveauSanction;
  assoConnectOk: boolean;
  pointsRegulier: number;
  pointsSept?: number;
  pointsOct?: number;
  pointsNov?: number;
  pointsDec?: number;
  jetonsSecondaire: number;
  pointsInterclub: number;
}

export interface Evenement {
  id: string;
  titre: string;
  type:
    | "regulier"
    | "secondaire"
    | "interclub"
    | "tournoi_membre"
    | "main_event"
    | "exterieur";
  dateIso: string;
  lieu: string;
  placesMax?: number;
  inscrits: string[];
}

export interface Idee {
  id: string;
  auteur: string;
  texte: string;
  votes: number;
  statut: "En attente" | "Validée" | "Refusée";
}

export const INFOS_STATUTS = {
  titre: "OPC Larche, La Feuillade, Official Poker Club",
  siege: "30 Grande Rue Alexis Jaubert, 19600 Larche",
  maj: "30 octobre 2026",
  jeux: "Poker, Tarot, Belote",
  inscription: "AssoConnect (don libre, non obligatoire)",
  clotureSaison: "Dernier jeudi avant la trêve hivernale de décembre",
  postesBureau: [
    "Président(e)",
    "Vice-Président(e)",
    "Secrétaire",
    "Vice-Secrétaire",
    "Trésorier(ère)",
    "Vice-Trésorier(ère)",
    "Chargé(e) de communication",
  ],
};

export const PARTENAIRES = [
  { nom: "Kill Tilt", role: "Partenaire formation" },
  { nom: "Texapoker", role: "Circuit live" },
  { nom: "Arena Poker Camp", role: "Stages poker" },
];

export const MEMBRES_INIT: Membre[] = [
  { id: "m1", prenom: "Mteenono", nom: "OPC", pseudo: "MTEENONO", age: 35, sexe: "Homme", telephone: "", email: "mteenono@opc19.fr", role: "bureau", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 192, pointsSept: 21, pointsOct: 66, pointsNov: 61, pointsDec: 44, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m2", prenom: "Sistou", nom: "OPC", pseudo: "SISTOU", age: 35, sexe: "Homme", telephone: "", email: "sistou@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 181, pointsSept: 35, pointsOct: 42, pointsNov: 60, pointsDec: 44, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m3", prenom: "Daffy", nom: "OPC", pseudo: "DAFFY", age: 35, sexe: "Homme", telephone: "", email: "daffy@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 172, pointsSept: 5, pointsOct: 75, pointsNov: 52, pointsDec: 31, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m4", prenom: "Narco", nom: "OPC", pseudo: "NARCO", age: 35, sexe: "Homme", telephone: "", email: "narco@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 170, pointsSept: 46, pointsOct: 48, pointsNov: 32, pointsDec: 44, jetonsSecondaire: 69400, pointsInterclub: 0 },
  { id: "m5", prenom: "Chris.C", nom: "OPC", pseudo: "CHRIS.C", age: 35, sexe: "Homme", telephone: "", email: "chrisc@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 165, pointsSept: 27, pointsOct: 56, pointsNov: 38, pointsDec: 44, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m6", prenom: "Yoan", nom: "OPC", pseudo: "YOAN", age: 35, sexe: "Homme", telephone: "", email: "yoan@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 164, pointsSept: 34, pointsOct: 77, pointsNov: 26, pointsDec: 27, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m7", prenom: "Kyky", nom: "OPC", pseudo: "KYKY", age: 35, sexe: "Homme", telephone: "", email: "kyky@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 163, pointsSept: 32, pointsOct: 34, pointsNov: 65, pointsDec: 32, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m8", prenom: "Louito", nom: "OPC", pseudo: "LOUITO", age: 35, sexe: "Homme", telephone: "", email: "louito@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 157, pointsSept: 21, pointsOct: 49, pointsNov: 40, pointsDec: 47, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m9", prenom: "Kiwiii", nom: "OPC", pseudo: "KIWIII", age: 35, sexe: "Homme", telephone: "", email: "kiwiii@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 143, pointsSept: 0, pointsOct: 37, pointsNov: 53, pointsDec: 31, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m10", prenom: "Imulus77", nom: "OPC", pseudo: "IMULUS77", age: 35, sexe: "Homme", telephone: "", email: "imulus77@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 142, pointsSept: 22, pointsOct: 52, pointsNov: 50, pointsDec: 18, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m11", prenom: "Yaka", nom: "OPC", pseudo: "YAKA", age: 35, sexe: "Homme", telephone: "", email: "yaka@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 130, pointsSept: 25, pointsOct: 33, pointsNov: 35, pointsDec: 37, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m12", prenom: "Charly", nom: "OPC", pseudo: "CHARLY", age: 35, sexe: "Homme", telephone: "", email: "charly@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 130, pointsSept: 28, pointsOct: 38, pointsNov: 37, pointsDec: 27, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m13", prenom: "Yann", nom: "OPC", pseudo: "YANN", age: 35, sexe: "Homme", telephone: "", email: "yann@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 122, pointsSept: 12, pointsOct: 31, pointsNov: 64, pointsDec: 15, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m14", prenom: "Mcfly", nom: "OPC", pseudo: "MCFLY", age: 35, sexe: "Homme", telephone: "", email: "mcfly@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 114, pointsSept: 26, pointsOct: 47, pointsNov: 18, pointsDec: 23, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m15", prenom: "Shooter", nom: "OPC", pseudo: "SHOOTER", age: 35, sexe: "Homme", telephone: "", email: "shooter@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 112, pointsSept: 35, pointsOct: 35, pointsNov: 29, pointsDec: 13, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m16", prenom: "Youss", nom: "OPC", pseudo: "YOUSS", age: 35, sexe: "Homme", telephone: "", email: "youss@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 101, pointsSept: 18, pointsOct: 33, pointsNov: 45, pointsDec: 5, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m17", prenom: "Brandon", nom: "OPC", pseudo: "BRANDON", age: 35, sexe: "Homme", telephone: "", email: "brandon@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 93, pointsSept: 24, pointsOct: 28, pointsNov: 7, pointsDec: 34, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m18", prenom: "Vincent", nom: "OPC", pseudo: "VINCENT", age: 35, sexe: "Homme", telephone: "", email: "vincent@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 76, pointsSept: 0, pointsOct: 17, pointsNov: 22, pointsDec: 37, jetonsSecondaire: 35300, pointsInterclub: 0 },
  { id: "m19", prenom: "Clement", nom: "OPC", pseudo: "CLEMENT", age: 35, sexe: "Homme", telephone: "", email: "clement@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 73, pointsSept: 0, pointsOct: 0, pointsNov: 37, pointsDec: 36, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m20", prenom: "Flo", nom: "OPC", pseudo: "FLO", age: 35, sexe: "Homme", telephone: "", email: "flo@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 49, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 49, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m21", prenom: "Carole", nom: "OPC", pseudo: "CAROLE", age: 35, sexe: "Femme", telephone: "", email: "carole@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 41, pointsSept: 21, pointsOct: 19, pointsNov: 1, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m22", prenom: "Marius", nom: "OPC", pseudo: "MARIUS", age: 35, sexe: "Homme", telephone: "", email: "marius@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 31, pointsSept: 16, pointsOct: 13, pointsNov: 2, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m23", prenom: "Lolette", nom: "OPC", pseudo: "LOLETTE", age: 35, sexe: "Femme", telephone: "", email: "lolette@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 24, pointsSept: 0, pointsOct: 0, pointsNov: 16, pointsDec: 8, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m24", prenom: "Papillon", nom: "OPC", pseudo: "PAPILLON", age: 35, sexe: "Homme", telephone: "", email: "papillon@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 23, pointsSept: 3, pointsOct: 18, pointsNov: 2, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m25", prenom: "Nicolas", nom: "OPC", pseudo: "NICOLAS", age: 35, sexe: "Homme", telephone: "", email: "nicolas@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 22, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 22, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m26", prenom: "Nitro", nom: "OPC", pseudo: "NITRO", age: 35, sexe: "Homme", telephone: "", email: "nitro@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 18, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 18, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m27", prenom: "Nico", nom: "OPC", pseudo: "NICO", age: 35, sexe: "Homme", telephone: "", email: "nico@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 18, pointsSept: 10, pointsOct: 0, pointsNov: 8, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m28", prenom: "Belette", nom: "OPC", pseudo: "BELETTE", age: 35, sexe: "Femme", telephone: "", email: "belette@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 18, pointsSept: 0, pointsOct: 18, pointsNov: 0, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m29", prenom: "Kal", nom: "OPC", pseudo: "KAL", age: 35, sexe: "Homme", telephone: "", email: "kal@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 14, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 14, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m30", prenom: "Kikinou", nom: "OPC", pseudo: "KIKINOU", age: 35, sexe: "Homme", telephone: "", email: "kikinou@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 12, pointsSept: 0, pointsOct: 0, pointsNov: 12, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m31", prenom: "Phillipe", nom: "OPC", pseudo: "PHILLIPE", age: 35, sexe: "Homme", telephone: "", email: "phillipe@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 6, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 6, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m32", prenom: "Jerem", nom: "OPC", pseudo: "JEREM", age: 35, sexe: "Homme", telephone: "", email: "jerem@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 22, pointsSept: 22, pointsOct: 0, pointsNov: 0, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m33", prenom: "Yaja_Riggs", nom: "OPC", pseudo: "YAJA_RIGGS", age: 35, sexe: "Homme", telephone: "", email: "yajariggs@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 0, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
  { id: "m34", prenom: "Imulus", nom: "OPC", pseudo: "IMULUS", age: 35, sexe: "Homme", telephone: "", email: "imulus@opc19.fr", role: "membre", statut: "actif", sanction: "aucun", assoConnectOk: true, pointsRegulier: 0, pointsSept: 0, pointsOct: 0, pointsNov: 0, pointsDec: 0, jetonsSecondaire: 20000, pointsInterclub: 0 },
];

export const EVENEMENTS_INIT: Evenement[] = [
  { id: "e1", titre: "Championnat Régulier (Jeudi soir)", type: "regulier", dateIso: "2027-01-07T20:30", lieu: "Larche (19)", placesMax: 32, inscrits: ["m1", "m2", "m4"] },
  { id: "e2", titre: "Championnat Secondaire — La Gachette", type: "secondaire", dateIso: "2027-01-14T20:30", lieu: "La Feuillade", placesMax: 24, inscrits: ["m4", "m18"] },
  { id: "e3", titre: "Interclub — Épreuve (10 joueurs)", type: "interclub", dateIso: "2027-02-06T13:30", lieu: "Déplacement 19", placesMax: 10, inscrits: ["m1", "m2"] },
  { id: "e4", titre: "Tournoi Réservé Membres", type: "tournoi_membre", dateIso: "2027-03-13T14:00", lieu: "Larche", placesMax: 32, inscrits: [] },
  { id: "e5", titre: "Main Event OPC (Ouvert à tous)", type: "main_event", dateIso: "2027-04-10T10:00", lieu: "Salle Polyvalente", inscrits: ["m1"] },
];

export const IDEES_INIT: Idee[] = [
  { id: "i1", auteur: "MTEENONO", texte: "Rappel auto 24h avant les épreuves interclub", votes: 12, statut: "Validée" },
];
