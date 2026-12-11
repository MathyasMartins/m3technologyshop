import { useEffect, useState } from "react";
import { MailWarning } from "lucide-react";
import { toast } from "sonner";
import { api, session, type User } from "@/lib/api";

/** Busca o cadastro atualizado (ex.: e-mail confirmado em outra aba) e guarda na sessão local. */
export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(session.user());
  useEffect(() => {
    if (!session.isLoggedIn()) return;
    api
      .me()
      .then((fresh) => {
        session.update(fresh);
        setUser(fresh);
      })
      .catch(() => undefined);
  }, []);
  return [user, setUser] as const;
}

/** Aviso com reenvio do link quando o e-mail ainda não foi confirmado. */
export function EmailVerificationNotice({ user, reason }: { user: User | null; reason?: string }) {
  const [sending, setSending] = useState(false);
  if (!user || user.emailVerifiedAt) return null;

  const resend = async () => {
    setSending(true);
    try {
      const { alreadyVerified } = await api.resendVerification();
      if (alreadyVerified) {
        toast.success("Seu e-mail já está confirmado. Recarregue a página.");
      } else {
        toast.success(`Enviamos um novo link para ${user.email}.`);
      }
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="notice-banner">
      <MailWarning size={18} />
      <span>
        <strong>Confirme seu e-mail.</strong> {reason ?? "Enviamos um link para"} <b>{user.email}</b>. Não encontrou? Veja o spam ou peça outro link.
      </span>
      <button type="button" className="button button-outline" onClick={resend} disabled={sending}>
        {sending ? "Enviando..." : "Reenviar link"}
      </button>
    </div>
  );
}
