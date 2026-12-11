// "Privacidade e dados": direitos do titular (LGPD art. 18) em autoatendimento.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Download, KeyRound, Trash2, UserPen } from "lucide-react";
import { toast } from "sonner";
import { api, session, type User } from "@/lib/api";

type Panel = "profile" | "password" | "delete" | null;

export function AccountPrivacy({ user, onUserChange }: { user: User; onUserChange: (user: User) => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone ?? "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [deletePassword, setDeletePassword] = useState("");

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const updated = await api.updateProfile({ name: profile.name, phone: profile.phone || null });
      session.update(updated);
      onUserChange(updated);
      setPanel(null);
      toast.success("Dados atualizados");
    });
  };

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { token, user: updated } = await api.changePassword(passwords);
      session.start(token, updated);
      setPasswords({ currentPassword: "", newPassword: "" });
      setPanel(null);
      toast.success("Senha alterada. Os outros dispositivos foram desconectados.");
    });
  };

  const exportData = () =>
    run(async () => {
      const data = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "meus-dados-m3-technology.json";
      link.click();
      URL.revokeObjectURL(url);
    });

  const deleteAccount = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.deleteAccount(deletePassword);
      session.end();
      window.location.assign("/?conta=excluida");
    });
  };

  return (
    <div className="privacy-panel">
      <div className="account-section-title">
        <div>
          <p className="eyebrow">LGPD</p>
          <h2>Privacidade e dados</h2>
        </div>
        <Link className="text-link" to="/privacidade">
          Política de Privacidade
        </Link>
      </div>

      <div className="privacy-actions">
        <button type="button" className="button button-outline" onClick={() => setPanel(panel === "profile" ? null : "profile")}>
          <UserPen size={15} /> Corrigir meus dados
        </button>
        <button type="button" className="button button-outline" onClick={() => setPanel(panel === "password" ? null : "password")}>
          <KeyRound size={15} /> Trocar senha
        </button>
        <button type="button" className="button button-outline" onClick={exportData} disabled={busy}>
          <Download size={15} /> Baixar meus dados
        </button>
        <button type="button" className="button button-outline danger" onClick={() => setPanel(panel === "delete" ? null : "delete")}>
          <Trash2 size={15} /> Excluir conta
        </button>
      </div>

      {panel === "profile" && (
        <form className="form-grid payment-panel" onSubmit={saveProfile}>
          <label>
            Nome completo
            <input required minLength={2} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </label>
          <label>
            Telefone (opcional)
            <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="(11) 99999-0000" />
          </label>
          <p className="muted span-2">Para trocar o e-mail da conta, fale com o suporte. Endereços são corrigidos na lista acima.</p>
          <div className="form-actions span-2">
            <button className="button button-primary" disabled={busy}>
              Salvar
            </button>
          </div>
        </form>
      )}

      {panel === "password" && (
        <form className="form-grid payment-panel" onSubmit={changePassword}>
          <label>
            Senha atual
            <input required type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
          </label>
          <label>
            Nova senha
            <input required type="password" minLength={8} autoComplete="new-password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} placeholder="mínimo de 8 caracteres" />
          </label>
          <div className="form-actions span-2">
            <button className="button button-primary" disabled={busy}>
              Trocar senha
            </button>
            <Link className="text-link" to="/esqueci-senha">
              Esqueci a senha atual
            </Link>
          </div>
        </form>
      )}

      {panel === "delete" && (
        <form className="form-grid payment-panel" onSubmit={deleteAccount}>
          <div className="span-2">
            <strong>Excluir conta definitivamente</strong>
            <p className="muted">
              Apagamos seu cadastro, endereços, avaliações e mensagens. Os pedidos já feitos continuam guardados, sem ligação com seus dados, pelo prazo
              exigido pela legislação fiscal e do consumidor. Com pedidos em andamento, a exclusão fica disponível depois da entrega. Esta ação não pode
              ser desfeita.
            </p>
          </div>
          <label className="span-2">
            Confirme com sua senha
            <input required type="password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
          </label>
          <div className="form-actions span-2">
            <button className="button button-primary danger" disabled={busy}>
              Excluir minha conta
            </button>
            <button type="button" className="button button-outline" onClick={() => setPanel(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
