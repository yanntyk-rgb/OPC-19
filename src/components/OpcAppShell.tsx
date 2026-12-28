import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import {
  normaliserPseudoCanonique,
  verifierEmailRadie,
} from "../lib/sanctionsSync";
import { BadgeRadie, SanctionsGate } from "./SanctionsGate";
import { BureauSanctionsTab } from "./BureauSanctionsTab";
import { TopTab } from "./TopTab";
import { TopInterclubTab, type JoueurClubOption } from "./TopInterclubTab";
import type { ResultatInterclub } from "../lib/interclubSync";

export interface ProfilOpc {
  id: string;
  pseudo?: string | null;
  prenom?: string | null;
  nom?: string | null;
  email?: string | null;
  role?: string | null;
  est_radie?: boolean | null;
  motif_radiation?: string | null;
}

interface OpcAppShellProps {
  profil: ProfilOpc | null;
  isBureau: boolean;
  ongletActif: "top" | "interclub" | "sanctions" | "autre";
  modeTop?: "championnat" | "gachette";
  pointsSoireeJeudi?: Record<string, number>;
  moisSoireeJeudi?: string;
  resultatsInterclub: ResultatInterclub[];
  onEnregistrerInterclub: (row: ResultatInterclub) => Promise<boolean>;
  onSupprimerInterclub: (dateEpreuve: string, joueurId: string) => Promise<void>;
  onProfilBloque?: (message: string) => void;
  children?: ReactNode;
}

export function OpcAppShell({
  profil,
  isBureau,
  ongletActif,
  modeTop = "championnat",
  pointsSoireeJeudi = {},
  moisSoireeJeudi = "dec",
  resultatsInterclub,
  onEnregistrerInterclub,
  onSupprimerInterclub,
  onProfilBloque,
  children,
}: OpcAppShellProps) {
  const [joueursClub, setJoueursClub] = useState<JoueurClubOption[]>([]);

  useEffect(() => {
    if (!profil?.est_radie) return;
    const motif = profil.motif_radiation || "Radiation prononcée par le Bureau OPC.";
    onProfilBloque?.(`Compte radié : connexion refusée. Motif : ${motif}`);
    void supabase.auth.signOut();
  }, [profil, onProfilBloque]);

  useEffect(() => {
    let actif = true;
    const chargerJoueurs = async () => {
      const [profilsRes, jeudiRes, gachetteRes] = await Promise.all([
        supabase.from("profils").select("id, pseudo, prenom, nom, email, est_radie"),
        supabase.from("classement_jeudi").select("pseudo"),
        supabase.from("gachette_classement").select("pseudo"),
      ]);
      if (!actif) return;

      const map = new Map<string, JoueurClubOption>();
      const cle = (s: string) =>
        normaliserPseudoCanonique(s).toLowerCase().replace(/[._\s-]/g, "").trim();

      for (const p of profilsRes.data ?? []) {
        const raw = p as Record<string, unknown>;
        const pseudo = normaliserPseudoCanonique(
          String(
            raw.pseudo ||
              raw.prenom ||
              (typeof raw.email === "string" ? raw.email.split("@")[0] : "") ||
              "",
          ),
        );
        const k = cle(pseudo);
        if (!k || map.has(k)) continue;
        map.set(k, {
          id: String(raw.id ?? `profil-${k}`),
          pseudo,
          identite: [raw.prenom, raw.nom].filter(Boolean).join(" ") || undefined,
        });
      }

      for (const r of [...(jeudiRes.data ?? []), ...(gachetteRes.data ?? [])]) {
        const raw = r as Record<string, unknown>;
        const pseudo = normaliserPseudoCanonique(String(raw.pseudo ?? ""));
        const k = cle(pseudo);
        if (!k || map.has(k)) continue;
        map.set(k, { id: `club-${k}`, pseudo });
      }

      setJoueursClub(
        Array.from(map.values()).sort((a, b) =>
          a.pseudo.localeCompare(b.pseudo, "fr", { sensitivity: "base" }),
        ),
      );
    };

    void chargerJoueurs();
    return () => {
      actif = false;
    };
  }, []);

  const pseudoActif = normaliserPseudoCanonique(
    profil?.pseudo || profil?.prenom || profil?.email?.split("@")[0] || "Membre",
  );

  return (
    <SanctionsGate
      estRadie={Boolean(profil?.est_radie)}
      pseudo={pseudoActif}
      motifRadiation={profil?.motif_radiation}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300/25 bg-[#0A264E]/90 px-4 py-2.5 text-xs text-white">
          <div className="flex items-center">
            <span className="font-black text-amber-200">OPC 19 • TEAM GOLLUM</span>
            <span className="ml-2 text-sky-200">{pseudoActif}</span>
            <BadgeRadie estRadie={Boolean(profil?.est_radie)} />
          </div>
          {isBureau && (
            <span className="rounded-lg bg-amber-300/20 px-2.5 py-1 text-[11px] font-bold text-amber-200">
              Bureau actif
            </span>
          )}
        </div>

        {ongletActif === "top" && (
          <TopTab
            isBureau={isBureau}
            modeVue={modeTop}
            pointsSoireeJeudi={pointsSoireeJeudi}
            moisSoireeJeudi={moisSoireeJeudi}
          />
        )}

        {ongletActif === "interclub" && (
          <TopInterclubTab
            isBureau={isBureau}
            joueursClub={joueursClub}
            resultats={resultatsInterclub}
            onEnregistrer={onEnregistrerInterclub}
            onSupprimer={onSupprimerInterclub}
          />
        )}

        {ongletActif === "sanctions" && isBureau && (
          <BureauSanctionsTab acteurPseudo={pseudoActif} />
        )}

        {ongletActif === "autre" && children}
      </div>
    </SanctionsGate>
  );
}

export async function connexionSecuriseeOpc(email: string, password: string) {
  const statut = await verifierEmailRadie(email);
  if (statut.estRadie) {
    return {
      data: null,
      error: {
        message: `Compte radié : connexion refusée. Motif : ${statut.motif}`,
      },
    };
  }
  return supabase.auth.signInWithPassword({ email, password });
}
