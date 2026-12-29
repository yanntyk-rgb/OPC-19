import { useState } from "react";

interface ConfirmationCritiqueModalProps {
  ouvert: boolean;
  titre: string;
  description: string;
  motCleAttendu: string;
  libelleBouton: string;
  onAnnuler: () => void;
  onConfirmer: () => Promise<void> | void;
}

export function ConfirmationCritiqueModal({
  ouvert,
  titre,
  description,
  motCleAttendu,
  libelleBouton,
  onAnnuler,
  onConfirmer,
}: ConfirmationCritiqueModalProps) {
  const [saisie, setSaisie] = useState("");
  const [coche, setCoche] = useState(false);
  const [enCours, setEnCours] = useState(false);

  if (!ouvert) return null;

  const valide = coche && saisie.trim().toUpperCase() === motCleAttendu.toUpperCase();

  const executer = async () => {
    if (!valide || enCours) return;
    setEnCours(true);
    try {
      await onConfirmer();
      setSaisie("");
      setCoche(false);
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md space-y-3 rounded-2xl border border-rose-400/50 bg-[#0A192F] p-5 text-xs text-slate-100 shadow-2xl">
        <h3 className="text-base font-black text-rose-300">{titre}</h3>
        <p className="leading-relaxed text-slate-200">{description}</p>

        <label className="flex items-start gap-2 rounded-xl border border-slate-700 bg-[#071120] p-3">
          <input
            type="checkbox"
            checked={coche}
            onChange={(e) => setCoche(e.target.checked)}
            className="mt-0.5"
          />
          <span>Je confirme avoir vérifié l’impact et vouloir exécuter cette action.</span>
        </label>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-amber-200">
            Tape <strong>{motCleAttendu}</strong> pour débloquer :
          </label>
          <input
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder={motCleAttendu}
            className="w-full rounded-xl border border-slate-600 bg-[#071120] px-3 py-2 text-sm font-bold text-white"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setSaisie("");
              setCoche(false);
              onAnnuler();
            }}
            className="rounded-xl bg-slate-700 px-4 py-2 font-bold text-slate-100"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!valide || enCours}
            onClick={executer}
            className="rounded-xl bg-rose-600 px-4 py-2 font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {enCours ? "Traitement..." : libelleBouton}
          </button>
        </div>
      </div>
    </div>
  );
}
