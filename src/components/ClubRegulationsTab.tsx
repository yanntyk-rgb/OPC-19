import { useState } from "react";

const PDF_URL = "/docs/reglement-tda-2026.pdf";

export function ClubRegulationsTab() {
  const [activeTab, setActiveTab] = useState<"guide" | "docs">("guide");

  return (
    <section className="space-y-4">
      <div
        role="tablist"
        aria-label="Navigation règlements"
        className="sticky top-0 z-10 grid grid-cols-1 gap-2 rounded-2xl border border-slate-700 bg-slate-900/95 p-1.5 backdrop-blur sm:grid-cols-[1.25fr_1fr]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "guide"}
          onClick={() => setActiveTab("guide")}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold transition ${
            activeTab === "guide"
              ? "bg-amber-400 text-slate-950 shadow"
              : "border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
          }`}
        >
          <span>⚡</span>
          <span>Guide pratique</span>
          <span className="rounded-full bg-black/25 px-2 py-0.5 text-[11px] uppercase tracking-wider">
            Essentiel
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "docs"}
          onClick={() => setActiveTab("docs")}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold transition ${
            activeTab === "docs"
              ? "bg-cyan-400 text-slate-950 shadow"
              : "bg-slate-800 text-slate-100 hover:bg-slate-700"
          }`}
        >
          <span>📁</span>
          <span>Documents et Règlements</span>
        </button>
      </div>

      {activeTab === "guide" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-cyan-400">
                Réflexes de table • OPC-19
              </p>
              <h3 className="text-lg font-bold text-white">
                Guide pratique du joueur &amp; de l&apos;arbitrage
              </h3>
              <p className="text-sm text-slate-300">
                Les réflexes clés en soirée club avant de consulter le texte officiel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("docs")}
              className="rounded-xl border border-slate-600 bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:border-cyan-400"
            >
              Ouvrir le PDF TDA 2026 →
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <span className="text-xs font-black text-amber-400">01</span>
              <h4 className="mt-1 font-bold text-white">Annonces &amp; gestes</h4>
              <p className="mt-1 text-sm text-slate-300">
                Annonce claire à ton tour ; évite les formulations ambiguës.
              </p>
            </article>
            <article className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <span className="text-xs font-black text-amber-400">02</span>
              <h4 className="mt-1 font-bold text-white">Cartes &amp; protection</h4>
              <p className="mt-1 text-sm text-slate-300">
                Cartes visibles et protégées ; à tapis, toutes les mains s&apos;ouvrent.
              </p>
            </article>
            <article className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <span className="text-xs font-black text-amber-400">03</span>
              <h4 className="mt-1 font-bold text-white">Temps &amp; rythme</h4>
              <p className="mt-1 text-sm text-slate-300">
                Respecte l&apos;ordre de parole, piles lisibles et demande de <em>time</em> au floor.
              </p>
            </article>
            <article className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <span className="text-xs font-black text-amber-400">04</span>
              <h4 className="mt-1 font-bold text-white">Décision du floor</h4>
              <p className="mt-1 text-sm text-slate-300">
                L&apos;équité et le bon sens priment ; les décisions des floors sont définitives.
              </p>
            </article>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-cyan-400">
                Référentiel officiel
              </p>
              <h3 className="text-lg font-bold text-white">
                Règlement TDA 2026 (Texapoker × TDA — v1.3)
              </h3>
              <p className="text-sm text-slate-300">
                Version longue traduite en français (22 décembre 2026).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={PDF_URL}
                download="Reglement-TDA-2026-OPC19.pdf"
                className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950"
              >
                ⬇ Télécharger PDF
              </a>
              <a
                href={PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-600 bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
              >
                ↗ Plein écran
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
            <object
              data={`${PDF_URL}#toolbar=1&navpanes=1`}
              type="application/pdf"
              className="h-[72vh] min-h-[460px] w-full"
              aria-label="Règlement TDA 2026 PDF"
            >
              <div className="space-y-3 p-6 text-center">
                <p className="text-sm text-slate-300">
                  Aperçu PDF indisponible dans ce navigateur.
                </p>
                <a
                  href={PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950"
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
