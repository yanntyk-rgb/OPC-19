interface ClubRegulationsTabProps {
  internalRulesHref?: string;
  onOpenInternalRules?: () => void;
  tdaPdfHref?: string;
  onOpenGuide?: () => void;
  guideHref?: string;
}

export function ClubRegulationsTab({
  internalRulesHref = "/docs/reglement-interieur-opc.pdf",
  onOpenInternalRules,
  tdaPdfHref = "/docs/reglement-tda-2026.pdf",
  onOpenGuide,
  guideHref = "#guide-pratique",
}: ClubRegulationsTabProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-sky-400/30 bg-[#0b2a4a]/90 p-4 shadow-xl sm:p-5">
      {/* 1. Règlement intérieur (conservé) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/30 bg-[#0d355d] px-4 py-3.5">
        <div>
          <h3 className="text-sm font-extrabold text-amber-300 sm:text-base">
            Règlement intérieur — OPC Larche La Feuillade
          </h3>
          <p className="text-xs text-sky-100/85 sm:text-sm">
            Consultation directe du PDF officiel
          </p>
        </div>
        {onOpenInternalRules ? (
          <button
            type="button"
            onClick={onOpenInternalRules}
            className="shrink-0 rounded-xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
          >
            Ouvrir le PDF →
          </button>
        ) : (
          <a
            href={internalRulesHref}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
          >
            Ouvrir le PDF →
          </a>
        )}
      </div>

      {/* 2. Nouveau : Règlement TDA 2026 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/35 bg-[#0f3f6e] px-4 py-3.5">
        <div>
          <h3 className="text-sm font-extrabold text-sky-200 sm:text-base">
            Règlement officiel TDA 2026 (Texapoker × TDA)
          </h3>
          <p className="text-xs text-sky-100/85 sm:text-sm">
            Version longue traduite en français — PDF complet
          </p>
        </div>
        <a
          href={tdaPdfHref}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-xl bg-sky-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow transition hover:bg-sky-300"
        >
          Ouvrir le PDF →
        </a>
      </div>

      {/* 3. Guide pratique boosté */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-emerald-300/80 bg-gradient-to-r from-emerald-950/90 via-[#0b4a4b] to-emerald-900/80 px-4 py-4 ring-2 ring-emerald-400/30">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-emerald-200">
            <span>⚡</span>
            <span>À lire en priorité</span>
          </div>
          <h3 className="text-base font-extrabold text-emerald-200 sm:text-lg">
            Guide pratique de l&apos;application (Membres)
          </h3>
          <p className="text-xs text-emerald-50/90 sm:text-sm">
            Notice simple et ludique pour utiliser toutes les fonctions d&apos;OPC 19.
          </p>
        </div>
        {onOpenGuide ? (
          <button
            type="button"
            onClick={onOpenGuide}
            className="shrink-0 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-black text-slate-950 shadow-md transition hover:bg-emerald-300"
          >
            Ouvrir le guide →
          </button>
        ) : (
          <a
            href={guideHref}
            className="shrink-0 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-black text-slate-950 shadow-md transition hover:bg-emerald-300"
          >
            Ouvrir le guide →
          </a>
        )}
      </div>
    </div>
  );
}
