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
  {
    id: "m1",
    prenom: "Président",
    nom: "OPC",
    pseudo: "Gollum_19",
    age: 53,
    sexe: "Homme",
    telephone: "06 00 00 00 00",
    email: "bureau@opc19.fr",
    role: "bureau",
    statut: "actif",
    sanction: "aucun",
    assoConnectOk: true,
    pointsRegulier: 420,
    jetonsSecondaire: 158000,
    pointsInterclub: 94,
  },
  {
    id: "m2",
    prenom: "Lucas",
    nom: "Dupont",
    pseudo: "AsDeLarche",
    age: 34,
    sexe: "Homme",
    telephone: "06 11 22 33 44",
    email: "lucas@exemple.fr",
    role: "membre",
    statut: "en_attente",
    sanction: "aucun",
    assoConnectOk: false,
    pointsRegulier: 0,
    jetonsSecondaire: 0,
    pointsInterclub: 0,
  },
  {
    id: "m3",
    prenom: "Camille",
    nom: "Martin",
    pseudo: "Feuillade_AA",
    age: 29,
    sexe: "Femme",
    telephone: "06 55 66 77 88",
    email: "camille@exemple.fr",
    role: "membre",
    statut: "actif",
    sanction: "avertissement_1",
    assoConnectOk: true,
    pointsRegulier: 385,
    jetonsSecondaire: 132000,
    pointsInterclub: 86,
  },
];

export const EVENEMENTS_INIT: Evenement[] = [
  {
    id: "e1",
    titre: "Championnat Régulier (Jeudi soir)",
    type: "regulier",
    dateIso: "2027-01-07T20:30",
    lieu: "Larche (19)",
    placesMax: 30,
    inscrits: ["m1", "m3"],
  },
  {
    id: "e2",
    titre: "Championnat Secondaire (Jetons)",
    type: "secondaire",
    dateIso: "2027-01-14T20:30",
    lieu: "La Feuillade",
    placesMax: 24,
    inscrits: ["m1"],
  },
  {
    id: "e3",
    titre: "Interclub — Épreuve (10 joueurs)",
    type: "interclub",
    dateIso: "2027-02-06T13:30",
    lieu: "Déplacement 19",
    placesMax: 10,
    inscrits: ["m1", "m3"],
  },
  {
    id: "e4",
    titre: "Tournoi Réservé Membres",
    type: "tournoi_membre",
    dateIso: "2027-03-13T14:00",
    lieu: "Larche",
    placesMax: 32,
    inscrits: [],
  },
  {
    id: "e5",
    titre: "Main Event OPC (Ouvert à tous)",
    type: "main_event",
    dateIso: "2027-04-10T10:00",
    lieu: "Salle Polyvalente",
    inscrits: ["m1"],
  },
];

export const IDEES_INIT: Idee[] = [
  {
    id: "i1",
    auteur: "Feuillade_AA",
    texte: "Rappel auto 24h avant les épreuves interclub",
    votes: 12,
    statut: "Validée",
  },
];