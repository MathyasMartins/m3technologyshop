import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";

type Recipient = { email: string; name?: string };

type EmailMessage = {
  to: Recipient;
  subject: string;
  html: string;
  text: string;
  tag: string;
};

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

/** Layout único dos e-mails: tabela simples, estilos inline (compatível com Gmail/Outlook). */
function layout(title: string, paragraphs: string[], action?: { label: string; url: string }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#33414a">${p}</p>`).join("");
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#0f3b47;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:6px">${escapeHtml(action.label)}</a></p>
       <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#6b7780">Se o botão não funcionar, copie e cole este endereço no navegador:<br><span style="word-break:break-all">${escapeHtml(action.url)}</span></p>`
    : "";
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f3f5f6;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px">
<tr><td style="padding:28px 32px 8px;font-size:20px;font-weight:700;color:#0f3b47">M³ Technology</td></tr>
<tr><td style="padding:8px 32px 24px"><h1 style="margin:0 0 16px;font-size:22px;color:#111b21">${escapeHtml(title)}</h1>${body}${button}</td></tr>
<tr><td style="padding:16px 32px 28px;border-top:1px solid #e5e9eb;font-size:12px;line-height:1.5;color:#8a959c">
Você recebeu este e-mail porque ele está ligado a uma conta na M³ Technology. É uma mensagem automática sobre a sua conta, não é propaganda.
</td></tr></table></td></tr></table></body></html>`;
}

/**
 * Envio de e-mails transacionais pela API do Brevo.
 * Sem BREVO_API_KEY (desenvolvimento local), o conteúdo é exibido no console em vez de enviado.
 */
export class EmailService {
  constructor(
    private readonly config = {
      apiKey: env.brevoApiKey,
      from: env.emailFrom,
      fromName: env.emailFromName,
      replyTo: env.emailReplyTo,
      production: env.nodeEnv === "production",
    },
  ) {}

  async send(message: EmailMessage) {
    if (!this.config.apiKey || !this.config.from) {
      if (this.config.production) throw new AppError(503, "Envio de e-mails indisponível no momento. Tente novamente mais tarde.");
      console.info(`[e-mail não enviado: BREVO_API_KEY ausente] para ${message.to.email} | ${message.subject}\n${message.text}`);
      return;
    }

    const response = await fetch(BREVO_URL, {
      method: "POST",
      headers: { "api-key": this.config.apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: this.config.from, name: this.config.fromName },
        to: [{ email: message.to.email, ...(message.to.name ? { name: message.to.name.slice(0, 70) } : {}) }],
        ...(this.config.replyTo ? { replyTo: { email: this.config.replyTo } } : {}),
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
        tags: [message.tag],
      }),
      signal: AbortSignal.timeout(15_000),
    }).catch((error: unknown) => {
      console.error("[e-mail] falha de rede ao chamar o Brevo:", error);
      throw new AppError(503, "Não foi possível enviar o e-mail agora. Tente novamente em instantes.");
    });

    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      console.error(`[e-mail] Brevo recusou o envio (${message.tag}): HTTP ${response.status} ${detail}`);
      throw new AppError(503, "Não foi possível enviar o e-mail agora. Tente novamente em instantes.");
    }
  }

  sendEmailVerification(to: Recipient, link: string) {
    const name = escapeHtml(to.name?.split(" ")[0] ?? "");
    return this.send({
      to,
      tag: "verificacao-email",
      subject: "Confirme seu e-mail na M³ Technology",
      html: layout(
        "Confirme seu e-mail",
        [
          `Olá${name ? `, ${name}` : ""}! Sua conta na M³ Technology foi criada.`,
          "Para finalizar compras, confirme que este e-mail é seu. O link vale por 24 horas.",
          "Se você não criou esta conta, ignore esta mensagem.",
        ],
        { label: "Confirmar e-mail", url: link },
      ),
      text: `Olá! Confirme seu e-mail na M³ Technology (o link vale por 24 horas):\n${link}\n\nSe você não criou esta conta, ignore esta mensagem.`,
    });
  }

  sendPasswordReset(to: Recipient, link: string) {
    return this.send({
      to,
      tag: "recuperacao-senha",
      subject: "Redefinição de senha da M³ Technology",
      html: layout(
        "Redefinir sua senha",
        [
          "Recebemos um pedido para redefinir a senha da sua conta.",
          "O link abaixo vale por 1 hora e só pode ser usado uma vez.",
          "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
        ],
        { label: "Criar nova senha", url: link },
      ),
      text: `Recebemos um pedido para redefinir a senha da sua conta na M³ Technology.\nCrie uma nova senha (link válido por 1 hora, uso único):\n${link}\n\nSe não foi você, ignore este e-mail.`,
    });
  }

  sendPasswordChanged(to: Recipient) {
    const when = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
    return this.send({
      to,
      tag: "senha-alterada",
      subject: "Sua senha da M³ Technology foi alterada",
      html: layout("Senha alterada", [
        `A senha da sua conta foi alterada em ${escapeHtml(when)} (horário de Brasília). Por segurança, todos os acessos anteriores foram encerrados.`,
        "Se não foi você, redefina sua senha imediatamente pela opção \"Esqueci minha senha\" e fale com o nosso suporte.",
      ]),
      text: `A senha da sua conta na M³ Technology foi alterada em ${when} (horário de Brasília). Se não foi você, use "Esqueci minha senha" e fale com o suporte.`,
    });
  }

  sendAccountDeleted(to: Recipient) {
    return this.send({
      to,
      tag: "conta-excluida",
      subject: "Sua conta na M³ Technology foi excluída",
      html: layout("Conta excluída", [
        "Conforme solicitado, excluímos sua conta e seus dados pessoais de cadastro.",
        "Os registros de pedidos já realizados são mantidos pelo prazo exigido pela legislação fiscal e de defesa do consumidor, conforme a nossa Política de Privacidade.",
        "Se não foi você quem pediu a exclusão, responda a este e-mail.",
      ]),
      text: "Conforme solicitado, excluímos sua conta na M³ Technology. Registros de pedidos são mantidos pelo prazo exigido em lei, conforme a Política de Privacidade.",
    });
  }
}

export const emailService = new EmailService();
