import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { api, session } from "@/lib/api";
import { Logo } from "@/components/Logo";

function AuthFrame({ eyebrow, title, text, children }: { eyebrow: string; title: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-orbit orbit-one" />
      <div className="auth-orbit orbit-two" />
      <Link to="/" className="auth-brand">
        <div className="logo-slot">
          <Logo />
        </div>
        <span>
          M³ <b>TECHNOLOGY</b>
        </span>
      </Link>
      <div className="auth-card">
        <div className="auth-card-head">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
        {children}
      </div>
      <div className="auth-footer">
        <span>© {new Date().getFullYear()} M³ Technology</span>
        <Link to="/privacidade">privacidade</Link>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    // O link é de uso único: evita a segunda chamada do StrictMode em desenvolvimento.
    if (started.current) return;
    started.current = true;
    api
      .verifyEmail(token)
      .then(() => {
        const user = session.user();
        if (user) session.update({ ...user, emailVerifiedAt: new Date().toISOString() });
        setState("ok");
      })
      .catch((err) => {
        setError((err as Error).message);
        setState("error");
      });
  }, [token]);

  if (state === "loading") return <AuthFrame eyebrow="verificação" title="Confirmando seu e-mail..."><p className="muted">Só um instante.</p></AuthFrame>;
  if (state === "error") {
    return (
      <AuthFrame eyebrow="verificação" title="Não foi possível confirmar." text={error}>
        <p className="muted">Entre na sua conta e peça um novo link de confirmação.</p>
        <Link to="/conta" className="button button-cyan full">
          Ir para minha conta <ArrowRight size={16} />
        </Link>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame eyebrow="verificação" title="E-mail confirmado." text="Tudo certo: sua conta já pode finalizar compras.">
      <Link to={session.isLoggedIn() ? "/checkout" : "/login"} className="button button-cyan full">
        {session.isLoggedIn() ? "Continuar comprando" : "Entrar na conta"} <ArrowRight size={16} />
      </Link>
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      setSent((await api.forgotPassword(email)).message);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthFrame eyebrow="recuperar acesso" title="Confira seu e-mail." text={sent}>
        <p className="muted">
          <MailCheck size={15} /> O link vale por 1 hora. Não encontrou? Veja a caixa de spam.
        </p>
        <Link to="/login" className="button button-cyan full">
          Voltar para o login <ArrowRight size={16} />
        </Link>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame eyebrow="recuperar acesso" title="Esqueceu a senha?" text="Informe o e-mail da conta e enviaremos um link para criar uma nova senha.">
      <form onSubmit={submit}>
        <label>
          E-mail
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
        </label>
        <button className="button button-cyan full" disabled={submitting}>
          {submitting ? "Enviando..." : "Enviar link"} <ArrowRight size={16} />
        </button>
      </form>
      <div className="auth-switch">
        Lembrou? <Link to="/login">Entrar</Link>
      </div>
    </AuthFrame>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("As senhas não conferem.");
      return;
    }
    setSubmitting(true);
    try {
      const { message } = await api.resetPassword(token, password);
      session.end(); // todas as sessões foram encerradas no servidor
      toast.success(message);
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFrame eyebrow="recuperar acesso" title="Crie uma nova senha." text="Depois disso, você entra com a nova senha em todos os dispositivos.">
      <form onSubmit={submit}>
        <label>
          Nova senha
          <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mínimo de 8 caracteres" />
        </label>
        <label>
          Repita a nova senha
          <input required type="password" minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <button className="button button-cyan full" disabled={submitting || !token}>
          {submitting ? "Salvando..." : "Salvar nova senha"} <ArrowRight size={16} />
        </button>
      </form>
      <div className="auth-switch">
        Link expirado? <Link to="/esqueci-senha">Pedir outro</Link>
      </div>
    </AuthFrame>
  );
}
