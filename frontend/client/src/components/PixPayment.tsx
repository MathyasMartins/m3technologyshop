import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import type { PixData } from "@/lib/api";

/** Exibe o QR code e o código copia-e-cola de um PIX pendente. */
export function PixPayment({ pix }: { pix: PixData }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pix.qrCode);
      toast.success("Código PIX copiado");
    } catch {
      toast.error("Não foi possível copiar. Selecione o código e copie manualmente.");
    }
  };

  return (
    <div className="pix-box">
      {pix.qrCodeBase64 && <img src={`data:image/png;base64,${pix.qrCodeBase64}`} alt="QR code do PIX" width={220} height={220} />}
      <p className="muted">Abra o app do seu banco, escolha pagar com PIX e leia o QR code, ou use o código abaixo.</p>
      <textarea readOnly value={pix.qrCode} onFocus={(e) => e.currentTarget.select()} rows={3} />
      <div className="form-actions">
        <button type="button" className="button button-primary" onClick={copy}>
          Copiar código PIX <Copy size={15} />
        </button>
        {pix.ticketUrl && (
          <a className="button button-outline" href={pix.ticketUrl} target="_blank" rel="noreferrer">
            Abrir no Mercado Pago <ExternalLink size={15} />
          </a>
        )}
      </div>
      {pix.expiresAt && <small className="muted">Válido até {new Date(pix.expiresAt).toLocaleString("pt-BR")}.</small>}
    </div>
  );
}
