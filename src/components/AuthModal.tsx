import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

type ModeAuth = "connexion" | "inscription" | "oubli";

interface AuthModalProps {
  onClose?: () => void;
  onSuccess: (message: string) => void;
  initialMode?: "connexion" | "inscription";
}

export function AuthModal({
  onClose,
  onSuccess,
  initialMode = "connexion",
}: AuthModalProps) {
  const [mode, setMode] = useState<ModeAuth>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [afficherMotDePasse, setAfficherMotDePasse] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const changerMode = (nouveauMode: ModeAuth) => {
    setMode(nouveauMode);
    setErreur(null);
    setInfo(null);
  };

  const handleConnexion = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setInfo(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setErreur(`Erreur Supabase : ${error.message} (code ${error.status})`);
      return;
    }

    onSuccess("Connexion réussie.");
    if (onClose) onClose();
  };

  const handleInscription = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setInfo(null);
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setErreur(`Erreur Supabase : ${error.message} (code ${error.status})`);
      return;
    }

    if (data.session) {
      onSuccess("Compte créé et connecté !");
      if (onClose) onClose();
    } else {
      setInfo(
        "Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse avant de te connecter."
      );
    }
  };

  const handleOubli = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setInfo(null);
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });

    setLoading(false);

    if (error) {
      setErreur(`Erreur Supabase : ${error.message}`);
      return;
    }

    setInfo(
      "Si un compte existe avec cet e-mail, un lien de réinitialisation vient d’être envoyé."
    );
  };

  const onSubmit =
    mode === "connexion"
      ? handleConnexion
      : mode === "inscription"
      ? handleInscription
      : handleOubli;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-[#0A1622] p-6 text-slate-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-wide text-cyan-300">
            {mode === "connexion" && "Connexion OPC 19"}
            {mode === "inscription" && "Créer un compte"}
            {mode === "oubli" && "Mot de passe oublié"}
          </h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              Fermer
            </button>
          )}
        </div>

        {/* Onglets Connexion / Créer un compte */}
        {mode !== "oubli" && (
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-900/90 p-1">
            <button
              type="button"
              onClick={() => changerMode("connexion")}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === "connexion"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => changerMode("inscription")}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === "inscription"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Créer un compte
            </button>
          </div>
        )}

        <p className="mb-4 text-xs text-slate-300">
          {mode === "connexion" && (
            <>
              Connecte-toi avec ton e-mail et ton mot de passe. L’accès à
              l’onglet <strong className="text-amber-300">Bureau</strong> est
              réservé aux comptes autorisés.
            </>
          )}
          {mode === "inscription" && (
            <>
              Crée ton accès membre <strong>Team Gollum • OPC 19</strong> avec
              ton adresse e-mail et un mot de passe (6 caractères minimum).
            </>
          )}
          {mode === "oubli" && (
            <>
              Saisis ton adresse e-mail pour recevoir un lien sécurisé et
              choisir un nouveau mot de passe.
            </>
          )}
        </p>

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-slate-300">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom.nom@exemple.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
            />
          </div>

          {mode !== "oubli" && (
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={afficherMotDePasse ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={afficherMotDePasse ? "Ton mot de passe" : "••••••••"}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 py-2 pl-3 pr-16 text-sm text-white outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => setAfficherMotDePasse((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-cyan-300 hover:bg-slate-800 hover:text-cyan-200"
                >
                  {afficherMotDePasse ? "Masquer" : "Voir"}
                </button>
              </div>
            </div>
          )}

          {mode === "connexion" && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => changerMode("oubli")}
                className="text-xs text-cyan-300 hover:underline"
              >
                Mot de passe oublié ?
              </button>
            </div>
          )}

          {erreur && (
            <p className="rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs text-red-200">
              {erreur}
            </p>
          )}

          {info && (
            <p className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
          >
            {loading
              ? "Patientez..."
              : mode === "connexion"
              ? "Se connecter"
              : mode === "inscription"
              ? "Créer mon compte"
              : "Envoyer le lien"}
          </button>

          {mode === "oubli" && (
            <button
              type="button"
              onClick={() => changerMode("connexion")}
              className="w-full rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Retour à la connexion
            </button>
          )}
        </form>
      </div>
    </div>
  );
}