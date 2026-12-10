import { useState } from "react";
import { toast } from "sonner";
import { api, type Address, type AddressInput } from "@/lib/api";

const empty: AddressInput = {
  recipientName: "",
  postalCode: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
};

/** Formulário de endereço com preenchimento automático pelo CEP (ViaCEP). */
export function AddressForm({
  defaultName = "",
  onSaved,
  onCancel,
}: {
  defaultName?: string;
  onSaved: (address: Address) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<AddressInput>({ ...empty, recipientName: defaultName });
  const [saving, setSaving] = useState(false);
  const set = (field: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: e.target.value }));

  const lookupCep = async () => {
    const cep = form.postalCode.replace(/\D/g, "");
    if (cep.length !== 8) return;
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      if (data.erro) {
        toast.error("CEP não encontrado. Preencha o endereço manualmente.");
        return;
      }
      setForm((current) => ({
        ...current,
        street: data.logradouro || current.street,
        neighborhood: data.bairro || current.neighborhood,
        city: data.localidade || current.city,
        state: data.uf || current.state,
      }));
    } catch {
      /* sem ViaCEP: a pessoa preenche manualmente */
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const address = await api.createAddress({ ...form, complement: form.complement || undefined });
      toast.success("Endereço salvo");
      onSaved(address);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-grid" onSubmit={submit}>
      <label className="span-2">
        Nome de quem recebe
        <input required value={form.recipientName} onChange={set("recipientName")} autoComplete="name" />
      </label>
      <label>
        CEP
        <input
          required
          inputMode="numeric"
          value={form.postalCode}
          onChange={set("postalCode")}
          onBlur={lookupCep}
          placeholder="00000-000"
          autoComplete="postal-code"
        />
      </label>
      <label>
        Número
        <input required value={form.number} onChange={set("number")} />
      </label>
      <label className="span-2">
        Rua
        <input required value={form.street} onChange={set("street")} autoComplete="address-line1" />
      </label>
      <label>
        Complemento
        <input value={form.complement ?? ""} onChange={set("complement")} placeholder="Opcional" />
      </label>
      <label>
        Bairro
        <input required value={form.neighborhood} onChange={set("neighborhood")} />
      </label>
      <label>
        Cidade
        <input required value={form.city} onChange={set("city")} autoComplete="address-level2" />
      </label>
      <label>
        UF
        <input required maxLength={2} value={form.state} onChange={set("state")} autoComplete="address-level1" />
      </label>
      <div className="form-actions span-2">
        <button className="button button-primary" disabled={saving}>
          {saving ? "Salvando..." : "Salvar endereço"}
        </button>
        {onCancel && (
          <button type="button" className="button button-outline" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

export function formatAddress(address: Partial<Address>) {
  const line1 = [address.street, address.number].filter(Boolean).join(", ");
  const line2 = [address.complement, address.neighborhood].filter(Boolean).join(" · ");
  const cep = address.postalCode ? address.postalCode.replace(/^(\d{5})(\d{3})$/, "$1-$2") : "";
  const line3 = [address.city && `${address.city}/${address.state}`, cep].filter(Boolean).join(" · ");
  return [line1, line2, line3].filter(Boolean);
}
