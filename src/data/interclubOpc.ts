export interface LigneEtapeInterclub {
  position: number;
  joueur: string;
  gain: number;
}

export const INTERCLUB_ETAPES_INFO: Record<1 | 2, { titre: string; lignes: LigneEtapeInterclub[] }> = {
  1: {
    titre: "Étape 1 — 19PKR.C",
    lignes: [
      { position: 1, joueur: "Jean pierre Mado", gain: 333.31 },
      { position: 2, joueur: "Olivier ducruezet", gain: 233.97 },
      { position: 3, joueur: "Christophe Laboye", gain: 94.58 },
      { position: 4, joueur: "Sébastien Lherm", gain: 102.81 },
      { position: 5, joueur: "Alexandre Robert", gain: 73.82 },
      { position: 6, joueur: "Xavier Strickler", gain: 53.98 },
      { position: 7, joueur: "Anton Sistaga", gain: 56.66 },
      { position: 8, joueur: "Thomas Chaumel", gain: 50.99 },
      { position: 9, joueur: "Emilien Laurence", gain: 46.45 },
      { position: 10, joueur: "Mélanie Barbier", gain: 77.73 },
      { position: 11, joueur: "Patrick Montastier", gain: 24.62 },
      { position: 12, joueur: "Cat_woman666", gain: 36.98 },
      { position: 13, joueur: "Louis-Edwin Dufeu", gain: 24.72 },
      { position: 14, joueur: "Emilie Brunoni", gain: 17.75 },
      { position: 15, joueur: "Xavier Bizot", gain: 31.02 },
      { position: 16, joueur: "Éric Rigondeau", gain: 29.49 },
      { position: 17, joueur: "Vivien Bleys", gain: 13.13 },
      { position: 18, joueur: "Damien Laurensou", gain: 11.9 },
      { position: 19, joueur: "Kylian Guyonnet", gain: 15.8 },
      { position: 20, joueur: "Youss Youss", gain: 14.8 },
      { position: 21, joueur: "Thibaut BONNEVAL", gain: 13.89 },
      { position: 22, joueur: "Kévin Zwank", gain: 8.06 },
      { position: 23, joueur: "Mymy", gain: 7.3 },
      { position: 24, joueur: "Jean pierre Burnay", gain: 6.59 },
      { position: 25, joueur: "Nicolas Kayser", gain: 5.95 },
      { position: 26, joueur: "Thierry Terrat", gain: 5.34 },
      { position: 27, joueur: "Godinho Nicolas", gain: 4.78 },
      { position: 28, joueur: "Yohan Tournier", gain: 4.26 },
      { position: 29, joueur: "yann Pradels", gain: 3.78 },
      { position: 30, joueur: "Bloody Fish", gain: 3.32 },
      { position: 31, joueur: "Olivier Duchatelet", gain: 2.9 },
      { position: 32, joueur: "Damien Gauthier", gain: 2.49 },
      { position: 33, joueur: "Sary Sou", gain: 2.12 },
      { position: 34, joueur: "Jean Patrick Montastier", gain: 6.76 },
      { position: 35, joueur: "Rémi Frauziol", gain: 1.43 },
      { position: 36, joueur: "Christophe Yvars", gain: 1.11 },
      { position: 37, joueur: "Tony Tony", gain: 0.81 },
      { position: 38, joueur: "No Mercy", gain: 0.53 },
      { position: 39, joueur: "Yoan Aymard", gain: 0.26 },
      { position: 40, joueur: "Nono Nono", gain: 0 },
    ],
  },
  2: {
    titre: "Étape 2 — OPC",
    lignes: [
      { position: 1, joueur: "Vivien Bleys", gain: 333.31 },
      { position: 2, joueur: "Pierre LAVENT", gain: 138.97 },
      { position: 3, joueur: "Vincent Vallat", gain: 219.58 },
      { position: 4, joueur: "Nicolas Kayser", gain: 122.81 },
      { position: 5, joueur: "Mathieu Cravedi", gain: 88.82 },
      { position: 6, joueur: "Jean-Baptiste Fourgous", gain: 98.98 },
      { position: 7, joueur: "Jean-Pierre Papy", gain: 46.66 },
      { position: 8, joueur: "Jean Patrick Montastier", gain: 40.99 },
      { position: 9, joueur: "Valentin Truc", gain: 36.45 },
      { position: 10, joueur: "Thomas Chaumel", gain: 32.73 },
      { position: 11, joueur: "Jeremy Thomasson", gain: 24.62 },
      { position: 12, joueur: "Patrick Montastier", gain: 26.98 },
      { position: 13, joueur: "Yohan Tournier", gain: 34.72 },
      { position: 14, joueur: "Stéphane Lherm", gain: 32.75 },
      { position: 15, joueur: "Sébastien Lherm", gain: 16.02 },
      { position: 16, joueur: "Emilie Brunoni", gain: 14.49 },
      { position: 17, joueur: "Jean Philippe Gex", gain: 13.13 },
      { position: 18, joueur: "Alexandre Robert", gain: 11.9 },
      { position: 19, joueur: "Christophe Yvars", gain: 10.8 },
      { position: 20, joueur: "Jerome Pechelat", gain: 14.8 },
      { position: 21, joueur: "Louis-Edwin Dufeu", gain: 13.89 },
      { position: 22, joueur: "Mathieu Lachièze", gain: 13.06 },
      { position: 23, joueur: "Éric Rigondeau", gain: 12.3 },
      { position: 24, joueur: "Damien Bayssiere", gain: 11.59 },
      { position: 25, joueur: "Omessad Texier", gain: 5.95 },
      { position: 26, joueur: "Fabien Borie", gain: 5.34 },
      { position: 27, joueur: "Gabriel Macedo", gain: 4.78 },
      { position: 28, joueur: "Kylian Guyonnet", gain: 4.26 },
      { position: 29, joueur: "Anton Sistaga", gain: 3.78 },
      { position: 30, joueur: "Rémi Frauziol", gain: 3.32 },
      { position: 31, joueur: "Olivier Duchatelet", gain: 2.9 },
      { position: 32, joueur: "Jean pierre Mado", gain: 2.49 },
      { position: 33, joueur: "Eric Dedieu", gain: 2.12 },
      { position: 34, joueur: "Simon Dayre", gain: 1.76 },
      { position: 35, joueur: "Emilien Laurence", gain: 1.43 },
      { position: 36, joueur: "Thierry Terrat", gain: 1.11 },
      { position: 37, joueur: "Yoan Aymard", gain: 0.81 },
      { position: 38, joueur: "Damien Gauthier", gain: 0.53 },
      { position: 39, joueur: "Jeremy Chayla", gain: 0.26 },
      { position: 40, joueur: "Jean pierre Burnay", gain: 0 },
    ],
  },
};

function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function estJoueurOpc(nom: string, pseudosOpc: string[]): boolean {
  const cible = normaliser(nom);
  if (!cible) return false;
  return pseudosOpc.some((p) => {
    const ref = normaliser(p);
    return ref.length >= 3 && (cible === ref || cible.includes(ref) || ref.includes(cible));
  });
}