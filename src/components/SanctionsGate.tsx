import { useEffect, type ReactNode } from "react";
import { supabase } from "../lib/supabase";

export function BadgeRadie({ estRadie }: { estRadie?: boolean }) {
  if (!estRadie) return null;
  return (
    <span className="ml-2 inline-flex items-center rounded-md border border-rose-300/70 bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
      Radié
    </span>
  );
}

interface EcranCompteRadieProps {
  pseudo?: string;
  motif?: string;
}

export function EcranCompteRadie({ pseudo, motif }: EcranCompteRadieProps) {
  useEffect(() => {
    void supabase.auth.signOut();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#06152B] p-4 text-white">
      <div className="w-full max-w-md space-y-4 rounded-3xl border-2 border-rose-500 bg-[#1B0911] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-black text-rose-200">Compte radié</h1>
          <BadgeRadie estRadie />
        </div>
        <p className="text-sm text-rose-100">
          {pseudo ? `${pseudo}, votre` : "Votre"} accès à l&apos;application OPC 19 est
          suspendu. Connexion et actions bloquées.
        </p>
        <div className="rounded-2xl border border-rose-400/40 bg-rose-950/60 p-3 text-xs text-rose-100">
          <strong>Motif :</strong> {motif || "Radiation prononcée par le Bureau OPC."}
        </div>
        <button
          type="button"
          onClick={() => {
            void supabase.auth.signOut().finally(() => {
              window.location.reload();
            });
          }}
          className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-black uppercase text-white hover:bg-rose-500"
        >
          Fermer la session
        </button>
      </div>
    </div>
  );
}

export interface SanctionsGateProps {
  estRadie?: boolean;
  pseudo?: string;
  motifRadiation?: string | null;
  children: ReactNode;
}

export function SanctionsGate({
  estRadie,
  pseudo,
  motifRadiation,
  children,
}: SanctionsGateProps) {
  if (estRadie) {
    return (
      <EcranCompteRadie
        pseudo={pseudo}
        motif={motifRadiation || "Radiation prononcée par le Bureau OPC."}
      />
    );
  }
  return <>{children}</>;
}
