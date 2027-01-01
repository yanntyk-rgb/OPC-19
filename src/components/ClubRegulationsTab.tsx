import { useState } from "react";

const PDF_URL = "/docs/reglement-tda-2026.pdf";

interface ClubRegulationsTabProps {
  onOpenInternalRules?: () => void;
  internalRulesHref?: string;
}

export function ClubRegulationsTab({
  onOpenInternalRules,
  internalRulesHref,
}: ClubRegulationsTabProps) {
  const [activeTab, setActiveTab] = useState<"guide" | "docs">("guide");

  return (
    <section className="space-y-4 text-stone-100">
      {/* Barre de navigation fluide : Guide pratique mis en avant */}
      <div
        role="tablist"
        aria-label="Navigation règlements"
        className="sticky top-0 z-10 grid grid-cols-1 gap-2 rounded-xl border border-stone-700/90 bg-stone-950/95 p-1.5 backdrop-blur sm:grid-cols-[1.3fr_1fr]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "guide"}
          onClick={() => setActiveTab("guide")}
          className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left font-bold tracking-wide transition ${
            activeTab === "guide"
              ? "border-amber-400 bg-amber-500 text-stone-950 shadow-[0_0_0_1px_rgba(251,191,36,0.35)]"
              : "border-amber-700/70 bg-stone-900 text-amber-300 hover:border-amber-500 hover:bg-stone-800"
          }`}
        >
          <span className="flex items-center gap-2">
            <span>⚡</span>
            <span>Guide pratique</span>
          </span>
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${
              activeTab === "guide"
                ? "bg-stone-950/20 text-stone-950"
                : "bg-amber-950 text-amber-300 border border-amber-700/60"
            }`}
          >
            À la table
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "docs"}
          onClick={() => setActiveTab("docs")}
          className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left font-bold tracking-wide transition ${
            activeTab === "docs"
              ? "border-red-500 bg-red-900/80 text-stone-50"
              : "border-stone-700 bg-stone-900 text-stone-200 hover:border-stone-500 hover:bg-stone-800"
          }`}
        >
          <span className="flex items-center gap-2">
            <span>📁</span>
            <span>Documents et Règlements</span>
          </span>
          <span className="text-xs opacity-75">2 docs</span>
        </button>
      </div>

      {activeTab === "guide" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-l-4 border-l-amber-500 border border-stone-800 bg-stone-900/90 p-5">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-400">
                OPC-19 • Réflexes rapides
              </p>
              <h3 className="mt-1 text-lg font-extrabold text-stone-50">
                Guide pratique du joueur &amp; de l&apos;arbitrage
              </h3>
              <p className="mt-1 text-sm text-stone-300">
                L&apos;essentiel en soirée avant d&apos;ouvrir le règlement intérieur ou le TDA 2026.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("docs")}
              className="rounded-lg border border-stone-600 bg-stone-950 px-4 py-2 text-sm font-bold text-stone-100 hover:border-amber-500"
            >
              Voir les documents →
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border border-stone-800 bg-stone-950 p-4">
              <span className="text-xs font-black tracking-widest text-amber-400">01</span>
              <h4 className="mt-1 font-bold text-stone-50">Annonces &amp; gestes</h4>
              <p className="mt-1 text-sm text-stone-300">
                Parole claire à ton tour ; évite les questions ambiguës qui valent annonce.
              </p>
            </article>
            <article className="rounded-xl border border-stone-800 bg-stone-950 p-4">
              <span className="text-xs font-black tracking-widest text-amber-400">02</span>
              <h4 className="mt-1 font-bold text-stone-50">Cartes &amp; protection</h4>
              <p className="mt-1 text-sm text-stone-300">
                Cartes visibles et protégées ; à tapis, toutes les mains s&apos;ouvrent.
              </p>
            </article>
            <article className="rounded-xl border border-stone-800 bg-stone-950 p-4">
              <span className="text-xs font-black tracking-widest text-amber-400">03</span>
              <h4 className="mt-1 font-bold text-stone-50">Rythme &amp; piles</h4>
              <p className="mt-1 text-sm text-stone-300">
                Respecte l&apos;ordre de parole, piles lisibles et demande de <em>time</em> au floor.
              </p>
            </article>
            <article className="rounded-xl border border-stone-800 bg-stone-950 p-4">
              <span className="text-xs font-black tracking-widest text-red-400">04</span>
              <h4 className="mt-1 font-bold text-stone-50">Arbitrage</h4>
              <p className="mt-1 text-sm text-stone-300">
                L&apos;équité et le bon sens priment ; les décisions des floors sont définitives.
              </p>
            </article>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Documents du club : Règlement intérieur CONSERVÉ + PDF TDA 2026 */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-700 bg-stone-900 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Club • Conservé
                </p>
                <h4 className="font-bold text-stone-50">Règlement intérieur OPC-19</h4>
                <p className="text-xs text-stone-300">
                  Règles locales, fonctionnement de l&apos;association et vie du club.
                </p>
              </div>
              {onOpenInternalRules ? (
                <button
                  type="button"
                  onClick={onOpenInternalRules}
                  className="shrink-0 rounded-lg border border-amber-500/70 bg-stone-950 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-stone-800"
                >
                  Consulter
                </button>
              ) : internalRulesHref ? (
                <a
                  href={internalRulesHref}
                  className="shrink-0 rounded-lg border border-amber-500/70 bg-stone-950 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-stone-800"
                >
                  Consulter
                </a>
              ) : (
                <span className="shrink-0 rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-stone-400">
                  À relier
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-700 bg-stone-900 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Référentiel officiel
                </p>
                <h4 className="font-bold text-stone-50">Règlement TDA 2026 (v1.3)</h4>
                <p className="text-xs text-stone-300">
                  Texapoker × TDA — PDF complet 37 pages.
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href={PDF_URL}
                  download="Reglement-TDA-2026-OPC19.pdf"
                  className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-extrabold text-stone-950"
                >
                  ⬇ PDF
                </a>
                <a
                  href={PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-stone-600 bg-stone-950 px-3 py-2 text-xs font-bold text-stone-100"
                >
                  ↗ Ouvrir
                </a>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-stone-700 bg-stone-950">
            <object
              data={`${PDF_URL}#toolbar=1&navpanes=1`}
              type="application/pdf"
              className="h-[72vh] min-h-[460px] w-full"
              aria-label="Règlement TDA 2026 PDF"
            >
              <div className="space-y-3 p-6 text-center">
                <p className="text-sm text-stone-300">
                  Aperçu PDF indisponible dans ce navigateur.
                </p>
                <a
                  href={PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-lg bg-amber-500 px-4 py-2 text-sm font-extrabold text-stone-950"
                >
                  Ouvrir le PDF TDA 2026
                </a>
              </div>
            </object>
          </div>
        </div>
      )}
    </section>
  );
}
