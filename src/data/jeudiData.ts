export interface ResultatJeudi {
  rang: number;
  pseudo: string;
  sept: number;
  oct: number;
  nov: number;
  dec: number;
  totalGeneral: number;
  statutConfirmation: "a_confirmer" | "confirme";
}

/**
* Calcule les points d'une manche du jeudi pour un joueur.
 * @param position Place finale (1 = vainqueur, nbJoueurs = premier sortant)
 * @param nbJoueurs Nombre total de participants à la manche
 * @param aElimineBounty true si le joueur a éliminé le joueur bounty (+2 pts)
 */
export function calculerPointsMancheJeudi(
  position: number,
  nbJoueurs: number,
  aElimineBounty = false
): { base: number; bonusPodium: number; bonusBounty: number; total: number } {
  const base = Math.max(1, nbJoueurs - position + 1);
  const bonusPodium = position === 1 ? 3 : position === 2 ? 2 : position === 3 ? 1 : 0;
  const bonusBounty = aElimineBounty ? 2 : 0;
  return {
    base,
    bonusPodium,
    bonusBounty,
    total: base + bonusPodium + bonusBounty,
  };
}

/**
 * Classement général du Championnat du Jeudi au 17/12/2026 (trêve de Noël).
 */
export const CLASSEMENT_JEUDI_INIT: ResultatJeudi[] = [
  { rang: 1, pseudo: "MTEENONO", sept: 21, oct: 66, nov: 61, dec: 44, totalGeneral: 192, statutConfirmation: "a_confirmer" },
  { rang: 2, pseudo: "SISTOU", sept: 35, oct: 42, nov: 60, dec: 44, totalGeneral: 181, statutConfirmation: "a_confirmer" },
  { rang: 3, pseudo: "DAFFY", sept: 5, oct: 75, nov: 52, dec: 31, totalGeneral: 172, statutConfirmation: "a_confirmer" },
  { rang: 4, pseudo: "NARCO", sept: 46, oct: 48, nov: 32, dec: 44, totalGeneral: 170, statutConfirmation: "a_confirmer" },
  { rang: 5, pseudo: "CHRIS.C", sept: 27, oct: 56, nov: 38, dec: 44, totalGeneral: 165, statutConfirmation: "a_confirmer" },
  { rang: 6, pseudo: "YOAN", sept: 34, oct: 77, nov: 26, dec: 27, totalGeneral: 164, statutConfirmation: "a_confirmer" },
  { rang: 7, pseudo: "KYKY", sept: 32, oct: 34, nov: 65, dec: 32, totalGeneral: 163, statutConfirmation: "a_confirmer" },
  { rang: 8, pseudo: "LOUITO", sept: 21, oct: 49, nov: 40, dec: 47, totalGeneral: 157, statutConfirmation: "a_confirmer" },
  { rang: 9, pseudo: "KIWIII", sept: 0, oct: 37, nov: 53, dec: 31, totalGeneral: 143, statutConfirmation: "a_confirmer" },
  { rang: 10, pseudo: "IMULUS77", sept: 22, oct: 52, nov: 50, dec: 18, totalGeneral: 142, statutConfirmation: "a_confirmer" },
  { rang: 11, pseudo: "YAKA", sept: 25, oct: 33, nov: 35, dec: 37, totalGeneral: 130, statutConfirmation: "a_confirmer" },
  { rang: 12, pseudo: "CHARLY", sept: 28, oct: 38, nov: 37, dec: 27, totalGeneral: 130, statutConfirmation: "a_confirmer" },
  { rang: 13, pseudo: "YANN", sept: 12, oct: 31, nov: 64, dec: 15, totalGeneral: 122, statutConfirmation: "a_confirmer" },
  { rang: 14, pseudo: "MCFLY", sept: 26, oct: 47, nov: 18, dec: 23, totalGeneral: 114, statutConfirmation: "a_confirmer" },
  { rang: 15, pseudo: "SHOOTER", sept: 35, oct: 35, nov: 29, dec: 13, totalGeneral: 112, statutConfirmation: "a_confirmer" },
  { rang: 16, pseudo: "YOUSS", sept: 18, oct: 33, nov: 45, dec: 5, totalGeneral: 101, statutConfirmation: "a_confirmer" },
  { rang: 17, pseudo: "BRANDON", sept: 24, oct: 28, nov: 7, dec: 34, totalGeneral: 93, statutConfirmation: "a_confirmer" },
  { rang: 18, pseudo: "VINCENT", sept: 0, oct: 17, nov: 22, dec: 37, totalGeneral: 76, statutConfirmation: "a_confirmer" },
  { rang: 19, pseudo: "CLEMENT", sept: 0, oct: 0, nov: 37, dec: 36, totalGeneral: 73, statutConfirmation: "a_confirmer" },
  { rang: 20, pseudo: "FLO", sept: 0, oct: 0, nov: 0, dec: 49, totalGeneral: 49, statutConfirmation: "a_confirmer" },
  { rang: 21, pseudo: "CAROLE", sept: 21, oct: 19, nov: 1, dec: 0, totalGeneral: 41, statutConfirmation: "a_confirmer" },
  { rang: 22, pseudo: "MARIUS", sept: 16, oct: 13, nov: 2, dec: 0, totalGeneral: 31, statutConfirmation: "a_confirmer" },
  { rang: 23, pseudo: "LOLETTE", sept: 0, oct: 0, nov: 16, dec: 8, totalGeneral: 24, statutConfirmation: "a_confirmer" },
  { rang: 24, pseudo: "PAPILLON", sept: 3, oct: 18, nov: 2, dec: 0, totalGeneral: 23, statutConfirmation: "a_confirmer" },
  { rang: 25, pseudo: "NICOLAS", sept: 0, oct: 0, nov: 0, dec: 22, totalGeneral: 22, statutConfirmation: "a_confirmer" },
  { rang: 26, pseudo: "NITRO", sept: 0, oct: 0, nov: 0, dec: 18, totalGeneral: 18, statutConfirmation: "a_confirmer" },
  { rang: 27, pseudo: "NICO.D", sept: 10, oct: 0, nov: 8, dec: 0, totalGeneral: 18, statutConfirmation: "a_confirmer" },
  { rang: 28, pseudo: "BELETTE", sept: 0, oct: 18, nov: 0, dec: 0, totalGeneral: 18, statutConfirmation: "a_confirmer" },
  { rang: 29, pseudo: "KAL", sept: 0, oct: 0, nov: 0, dec: 14, totalGeneral: 14, statutConfirmation: "a_confirmer" },
  { rang: 30, pseudo: "KIKINOU", sept: 0, oct: 0, nov: 12, dec: 0, totalGeneral: 12, statutConfirmation: "a_confirmer" },
  { rang: 31, pseudo: "PHILLIPE", sept: 0, oct: 0, nov: 0, dec: 6, totalGeneral: 6, statutConfirmation: "a_confirmer" },
];

/**
 * Liste unique des pseudos OPC à proposer à la confirmation lors de la création de compte.
 */
export const PSEUDOS_OPC_A_CONFIRMER = CLASSEMENT_JEUDI_INIT.map((j) => j.pseudo);