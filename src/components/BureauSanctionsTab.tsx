import { useEffect, useState, type FormEvent } from "react";
import {
  ajouterListeNoireRouge,
  chargerJoueursRadiesOpc,
  chargerListeNoireRouge,
  normaliserPseudoCanonique,
  radierJoueurOpc,
  reintegrerJoueurOpc,
  reintegrerListeNoireRouge,
  type EntreeListeNoireRouge,
  type JoueurRadieOpc,
} from "../lib/sanctionsSync";
import { supabase } from "../lib/supabase";
import { BadgeRadie } from "./SanctionsGate";

interface ProfilOption {
  id: string;
  pseudo: string;
  est_radie?: boolean;
}

interface BureauSanctionsTabProps {
  acteurPseudo: string;
}

export function BureauSanctionsTab({ acteurPseudo }: BureauSanctionsTabProps) {
  const [onglet, setOnglet] = useState<"rouge" | "noire_rouge">("rouge");
  const [radiesOpc, setRadiesOpc] = useState<JoueurRadieOpc[]>([]);
  const [listeNoire, setListeNoire] = useState<EntreeListeNoireRouge[]>([]);
  const [profilsOpc, setProfilsOpc] = useState<ProfilOption[]>([]);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [ficheRadie, setFicheRadie] = useState<JoueurRadieOpc | null>(null);
  const [confirmeReintRadie, setConfirmeReintRadie] = useState(false);

  const [ficheNoire, setFicheNoire] = useState<EntreeListeNoireRouge | null>(null);
  const [confirmeReintNoire, setConfirmeReintNoire] = useState(false);

  const [profilARadierId, setProfilARadierId] = useState("");
  const [motifRadiation, setMotifRadiation] = useState("");

  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [pseudo, setPseudo] = useState("");
  const [telephone, setTelephone] = useState("");
  const [email, setEmail] = useState("");
  const [club, setClub] = useState("");
  const [motifNoire, setMotifNoire] = useState("");

  const chargerTout = async () => {
    setChargement(true);
    const [radies, noire, profilsRes] = await Promise.all([
      chargerJoueursRadiesOpc(),
      chargerListeNoireRouge(),
      supabase.from("profils").select("id, pseudo, est_radie").order("pseudo"),
    ]);

    setRadiesOpc(radies);
    setListeNoire(noire);

    const options = Array.isArray(profilsRes.data)
      ? (profilsRes.data as ProfilOption[])
          .filter((p) => !p.est_radie)
          .map((p) => ({ ...p, pseudo: normaliserPseudoCanonique(p.pseudo) }))
      : [];
    setProfilsOpc(options);
    if (options[0] && !options.some((o) => o.id === profilARadierId)) {
      setProfilARadierId(options[0].id);
    }
    setChargement(false);
  };

  useEffect(() => {
    void chargerTout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const soumettreRadiationOpc = async (e: FormEvent) => {
    e.preventDefault();
    if (!profilARadierId) return;
    const res = await radierJoueurOpc({
      profilId: profilARadierId,
      motif: motifRadiation,
      radiePar: acteurPseudo,
    });
    if (!res.ok) {
      setMessage(`Erreur radiation : ${res.error}`);
      return;
    }
    setMotifRadiation("");
    setMessage("Joueur radié de l'OPC : accès bloqué et badge rouge activé.");
    await chargerTout();
  };

  const validerReintegrationOpc = async (joueur: JoueurRadieOpc) => {
    const res = await reintegrerJoueurOpc(joueur.id);
    if (!res.ok) {
      setMessage(`Erreur réintégration : ${res.error}`);
      return;
    }
    setFicheRadie(null);
    setConfirmeReintRadie(false);
    setMessage(`${joueur.pseudo} a été réintégré dans l'OPC.`);
    await chargerTout();
  };

  const soumettreAjoutListeNoire = async (e: FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !prenom.trim() || !motifNoire.trim()) {
      setMessage("Nom, prénom et motif sont obligatoires.");
      return;
    }
    const res = await ajouterListeNoireRouge({
      nom,
      prenom,
      pseudo: pseudo ? normaliserPseudoCanonique(pseudo) : "",
      telephone,
      email,
      club,
      motif: motifNoire,
      ajoutePar: acteurPseudo,
    });
    if (!res.ok) {
      setMessage(`Erreur ajout Liste Noire & Rouge : ${res.error}`);
      return;
    }
    setNom("");
    setPrenom("");
    setPseudo("");
    setTelephone("");
    setEmail("");
    setClub("");
    setMotifNoire("");
    setMessage("Personne ajoutée à la Liste Noire & Rouge.");
    await chargerTout();
  };

  const validerReintegrationNoire = async (entree: EntreeListeNoireRouge) => {
    const res = await reintegrerListeNoireRouge(entree.id, acteurPseudo);
    if (!res.ok) {
      setMessage(`Erreur réintégration : ${res.error}`);
      return;
    }
    setFicheNoire(null);
    setConfirmeReintNoire(false);
    setMessage(`${entree.prenom} ${entree.nom} a été retiré(e) de la Liste Noire & Rouge.`);
    await chargerTout();
  };

  return (
    <div className="space-y-4 text-xs text-sky-50">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setOnglet("rouge");
            setFicheNoire(null);
            setConfirmeReintNoire(false);
          }}
          className={`rounded-xl px-4 py-2 font-black transition ${
            onglet === "rouge"
              ? "border border-rose-300 bg-rose-600 text-white"
              : "border border-rose-400/35 bg-[#1C0D16] text-rose-200"
          }`}
        >
          Liste Rouge OPC ({radiesOpc.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setOnglet("noire_rouge");
            setFicheRadie(null);
            setConfirmeReintRadie(false);
          }}
          className={`rounded-xl px-4 py-2 font-black transition ${
            onglet === "noire_rouge"
              ? "border border-red-400 bg-zinc-950 text-red-400"
              : "border border-zinc-600 bg-zinc-900 text-zinc-200"
          }`}
        >
          Liste Noire & Rouge ({listeNoire.length})
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-amber-300/40 bg-amber-950/50 px-3 py-2 text-amber-100">
          {message}
        </div>
      )}

      {chargement ? (
        <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center">
          Chargement des listes disciplinaires...
        </div>
      ) : onglet === "rouge" ? (
        <div className="space-y-4">
          <form
            onSubmit={soumettreRadiationOpc}
            className="space-y-2.5 rounded-2xl border border-rose-400/40 bg-[#230B14]/90 p-3.5"
          >
            <p className="font-extrabold text-rose-200">Radier un joueur inscrit à l&apos;OPC</p>
            <div className="flex flex-wrap gap-2">
              <select
                value={profilARadierId}
                onChange={(e) => setProfilARadierId(e.target.value)}
                className="min-w-[180px] flex-1 rounded-xl border border-rose-300/30 bg-[#12060B] px-3 py-2 text-white"
              >
                {profilsOpc.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.pseudo}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={motifRadiation}
                onChange={(e) => setMotifRadiation(e.target.value)}
                placeholder="Cause de la radiation (obligatoire)"
                required
                className="min-w-[220px] flex-[2] rounded-xl border border-rose-300/30 bg-[#12060B] px-3 py-2 text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 font-black text-white hover:bg-rose-500"
              >
                Radier
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {radiesOpc.length === 0 ? (
              <div className="rounded-2xl border border-rose-400/25 bg-[#1B0A11]/70 p-4 text-center text-rose-200">
                Aucun joueur OPC radié actuellement.
              </div>
            ) : (
              radiesOpc.map((j) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between rounded-2xl border border-rose-400/40 bg-[#2A0D18]/90 px-4 py-3"
                >
                  <div className="flex items-center">
                    <span className="font-extrabold text-white">{j.pseudo}</span>
                    <BadgeRadie estRadie />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFicheRadie(j);
                      setConfirmeReintRadie(false);
                    }}
                    className="rounded-xl border border-rose-200/40 bg-rose-500/20 px-3 py-1.5 font-bold text-rose-100 hover:bg-rose-500/35"
                  >
                    Fiche / Réintégrer
                  </button>
                </div>
              ))
            )}
          </div>

          {ficheRadie && (
            <div className="space-y-3 rounded-2xl border-2 border-rose-400 bg-[#19060D] p-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center text-sm font-black text-rose-200">
                  Fiche joueur radié — {ficheRadie.pseudo}
                  <BadgeRadie estRadie />
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setFicheRadie(null);
                    setConfirmeReintRadie(false);
                  }}
                  className="text-rose-200 hover:text-white"
                >
                  Fermer
                </button>
              </div>
              <div className="grid gap-1.5 text-rose-100 sm:grid-cols-2">
                <p>
                  <strong>Identité :</strong>{" "}
                  {[ficheRadie.prenom, ficheRadie.nom].filter(Boolean).join(" ") || "—"}
                </p>
                <p>
                  <strong>E-mail :</strong> {ficheRadie.email || "—"}
                </p>
                <p>
                  <strong>Téléphone :</strong> {ficheRadie.telephone || "—"}
                </p>
                <p>
                  <strong>Radié par :</strong> {ficheRadie.radiePar || "Bureau OPC"}
                </p>
              </div>
              <div className="rounded-xl border border-rose-400/35 bg-rose-950/60 p-3">
                <strong className="text-rose-200">Cause de l&apos;exclusion :</strong>
                <p className="mt-1 text-white">{ficheRadie.motifRadiation}</p>
              </div>

              {!confirmeReintRadie ? (
                <button
                  type="button"
                  onClick={() => setConfirmeReintRadie(true)}
                  className="rounded-xl bg-amber-300 px-4 py-2 font-black text-slate-950 hover:bg-amber-200"
                >
                  Décider la réintégration
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-950/50 p-3">
                  <span className="font-bold text-amber-200">
                    Confirmer la réintégration de {ficheRadie.pseudo} ?
                  </span>
                  <button
                    type="button"
                    onClick={() => void validerReintegrationOpc(ficheRadie)}
                    className="rounded-lg bg-emerald-400 px-3 py-1.5 font-black text-slate-950"
                  >
                    Confirmer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmeReintRadie(false)}
                    className="rounded-lg border border-sky-200/40 px-3 py-1.5 text-white"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={soumettreAjoutListeNoire}
            className="grid gap-2 rounded-2xl border border-red-500/45 bg-zinc-950/95 p-3.5 sm:grid-cols-3"
          >
            <p className="font-extrabold text-red-400 sm:col-span-3">
              Ajouter un joueur indésirable (tous clubs confondus)
            </p>
            <input
              type="text"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Nom *"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
            />
            <input
              type="text"
              required
              value={prenom}
              onChange={(e) => setPrenom(e.target.value)}
              placeholder="Prénom *"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
            />
            <input
              type="text"
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              placeholder="Pseudo"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
            />
            <input
              type="tel"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              placeholder="Téléphone"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
            />
            <input
              type="text"
              value={club}
              onChange={(e) => setClub(e.target.value)}
              placeholder="Club (si existant)"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
            />
            <input
              type="text"
              required
              value={motifNoire}
              onChange={(e) => setMotifNoire(e.target.value)}
              placeholder="Manquement aux règles de bienséance / motif *"
              className="rounded-xl border border-red-500/40 bg-zinc-900 px-3 py-2 text-white sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-xl bg-red-600 px-4 py-2 font-black text-white hover:bg-red-500"
            >
              Ajouter à la liste
            </button>
          </form>

          <div className="space-y-2">
            {listeNoire.length === 0 ? (
              <div className="rounded-2xl border border-zinc-700 bg-zinc-950/80 p-4 text-center text-zinc-300">
                Aucune personne sur la Liste Noire & Rouge.
              </div>
            ) : (
              listeNoire.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-red-500/45 bg-zinc-950 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-white">
                      {item.prenom} {item.nom}
                    </span>
                    {item.pseudo && <span className="text-zinc-300">({item.pseudo})</span>}
                    {item.club && (
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-amber-200">
                        {item.club}
                      </span>
                    )}
                    <BadgeRadie estRadie />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFicheNoire(item);
                      setConfirmeReintNoire(false);
                    }}
                    className="rounded-xl border border-red-400/50 bg-red-950/60 px-3 py-1.5 font-bold text-red-100 hover:bg-red-900/60"
                  >
                    Fiche / Réintégrer
                  </button>
                </div>
              ))
            )}
          </div>

          {ficheNoire && (
            <div className="space-y-3 rounded-2xl border-2 border-red-500 bg-zinc-950 p-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-red-400">
                  Fiche Liste Noire & Rouge — {ficheNoire.prenom} {ficheNoire.nom}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setFicheNoire(null);
                    setConfirmeReintNoire(false);
                  }}
                  className="text-zinc-300 hover:text-white"
                >
                  Fermer
                </button>
              </div>
              <div className="grid gap-1.5 text-zinc-200 sm:grid-cols-2">
                <p>
                  <strong>Pseudo :</strong> {ficheNoire.pseudo || "—"}
                </p>
                <p>
                  <strong>Club :</strong> {ficheNoire.club || "Aucun / Indépendant"}
                </p>
                <p>
                  <strong>Téléphone :</strong> {ficheNoire.telephone || "—"}
                </p>
                <p>
                  <strong>E-mail :</strong> {ficheNoire.email || "—"}
                </p>
              </div>
              <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3">
                <strong className="text-red-300">Motif :</strong>
                <p className="mt-1 text-white">{ficheNoire.motif}</p>
              </div>

              {!confirmeReintNoire ? (
                <button
                  type="button"
                  onClick={() => setConfirmeReintNoire(true)}
                  className="rounded-xl bg-amber-300 px-4 py-2 font-black text-slate-950 hover:bg-amber-200"
                >
                  Décider la réintégration
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-950/50 p-3">
                  <span className="font-bold text-amber-200">
                    Confirmer la réintégration de {ficheNoire.prenom} {ficheNoire.nom} ?
                  </span>
                  <button
                    type="button"
                    onClick={() => void validerReintegrationNoire(ficheNoire)}
                    className="rounded-lg bg-emerald-400 px-3 py-1.5 font-black text-slate-950"
                  >
                    Confirmer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmeReintNoire(false)}
                    className="rounded-lg border border-sky-200/40 px-3 py-1.5 text-white"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
