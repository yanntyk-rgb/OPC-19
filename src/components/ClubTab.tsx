import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export interface MessageClub {
  id: string;
  auteur: string;
  contenu: string;
  created_at: string;
}

interface ClubTabProps {
  pseudoCourant: string;
  isBureau?: boolean;
}

export function ClubTab({ pseudoCourant, isBureau = false }: ClubTabProps) {
  const [messages, setMessages] = useState<MessageClub[]>([]);
  const [texte, setTexte] = useState("");
  const [chargement, setChargement] = useState(true);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerMessages = async () => {
    setErreur(null);
    const { data, error } = await supabase
      .from("club_discussions")
      .select("id, auteur, contenu, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setErreur(`Impossible de charger le forum : ${error.message}`);
      setChargement(false);
      return;
    }

    const propres: MessageClub[] = (data ?? []).map((row) => ({
      id: String(row.id),
      auteur: String(row.auteur || "Membre"),
      contenu: String(row.contenu || ""),
      created_at: String(row.created_at || new Date().toISOString()),
    }));

    setMessages(propres);
    setChargement(false);
  };

  useEffect(() => {
    let actif = true;
    void (async () => {
      await chargerMessages();
    })();

    const canal = supabase
      .channel("club-discussions-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "club_discussions" },
        (payload) => {
          if (!actif) return;
          const row = payload.new as Record<string, unknown>;
          const nouveau: MessageClub = {
            id: String(row.id),
            auteur: String(row.auteur || "Membre"),
            contenu: String(row.contenu || ""),
            created_at: String(row.created_at || new Date().toISOString()),
          };

          setMessages((prev) => {
            if (prev.some((m) => m.id === nouveau.id)) return prev;
            return [nouveau, ...prev];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "club_discussions" },
        (payload) => {
          if (!actif) return;
          const ancienId = String((payload.old as Record<string, unknown>)?.id ?? "");
          if (!ancienId) return;
          setMessages((prev) => prev.filter((m) => m.id !== ancienId));
        },
      )
      .subscribe();

    return () => {
      actif = false;
      void supabase.removeChannel(canal);
    };
  }, []);

  const envoyerMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (envoiEnCours) return;

    const contenuPropre = texte.trim();
    if (!contenuPropre) return;

    const auteurPropre = (pseudoCourant || "Membre").trim();
    setEnvoiEnCours(true);
    setErreur(null);

    const { data, error } = await supabase
      .from("club_discussions")
      .insert({
        auteur: auteurPropre,
        contenu: contenuPropre,
      })
      .select("id, auteur, contenu, created_at")
      .single();

    setEnvoiEnCours(false);

    if (error || !data) {
      setErreur(`Échec de l'envoi : ${error?.message ?? "réponse vide"}`);
      return;
    }

    const messageConfirme: MessageClub = {
      id: String(data.id),
      auteur: String(data.auteur || auteurPropre),
      contenu: String(data.contenu || contenuPropre),
      created_at: String(data.created_at || new Date().toISOString()),
    };

    // Mise à jour immédiate avec la ligne confirmée par Supabase
    setMessages((prev) => {
      if (prev.some((m) => m.id === messageConfirme.id)) return prev;
      return [messageConfirme, ...prev];
    });

    // On vide le champ uniquement APRÈS confirmation
    setTexte("");
  };

  const supprimerMessage = async (id: string) => {
    if (!isBureau) return;
    setErreur(null);

    const { error } = await supabase.from("club_discussions").delete().eq("id", id);
    if (error) {
      setErreur(`Suppression impossible : ${error.message}`);
      return;
    }

    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="space-y-3 text-xs text-sky-50">
      <div className="flex items-center justify-between rounded-2xl border border-sky-200/35 bg-[#103D78]/90 px-4 py-3">
        <div>
          <h2 className="text-sm font-extrabold text-amber-200">Forum du Club</h2>
          <p className="text-[11px] text-sky-200">
            Connecté en tant que <span className="font-bold text-white">{pseudoCourant || "Membre"}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void chargerMessages()}
          className="rounded-xl border border-sky-300/35 bg-[#0A264E] px-3 py-1.5 font-bold text-sky-100 hover:brightness-110"
        >
          Actualiser
        </button>
      </div>

      <form
        onSubmit={envoyerMessage}
        className="flex gap-2 rounded-2xl border border-sky-300/30 bg-[#0C2F61]/90 p-3"
      >
        <input
          type="text"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder="Écrire un message au club..."
          disabled={envoiEnCours}
          className="min-w-0 flex-1 rounded-xl border border-sky-300/30 bg-[#0A264E] px-3 py-2 text-white placeholder:text-sky-300/60"
        />
        <button
          type="submit"
          disabled={envoiEnCours || !texte.trim()}
          className="rounded-xl bg-amber-300 px-4 py-2 font-black text-slate-950 hover:bg-amber-200 disabled:opacity-50"
        >
          {envoiEnCours ? "Envoi..." : "Publier"}
        </button>
      </form>

      {erreur && (
        <div className="rounded-xl border border-rose-400/50 bg-rose-950/75 px-3 py-2 text-rose-100">
          {erreur}
        </div>
      )}

      {chargement ? (
        <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center text-sky-200">
          Chargement des messages...
        </div>
      ) : messages.length === 0 ? (
        <div className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/80 p-4 text-center text-sky-200">
          Aucun message pour le moment.
        </div>
      ) : (
        <div className="space-y-2">
          {messages.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-sky-300/25 bg-[#0F3A73]/90 px-4 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-amber-200">{m.auteur}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-sky-300">
                    {new Date(m.created_at).toLocaleString("fr-FR")}
                  </span>
                  {isBureau && (
                    <button
                      type="button"
                      onClick={() => void supprimerMessage(m.id)}
                      className="rounded-md border border-rose-400/40 px-1.5 py-0.5 text-[10px] text-rose-200 hover:bg-rose-950/70"
                    >
                      Suppr.
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-white">{m.contenu}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
