// Upload de imagens de produto direto do navegador para o Cloudinary.
// A API só assina o envio; o arquivo não passa pelo nosso servidor.
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { api, imageUrl } from "@/lib/api";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_IMAGES = 10;

async function uploadToCloudinary(file: File) {
  const signed = await api.admin.uploadSignature();
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", signed.timestamp);
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);
  form.append("allowed_formats", signed.allowed_formats);

  const response = await fetch(signed.uploadUrl, { method: "POST", body: form });
  const data = (await response.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!response.ok || !data.secure_url) throw new Error(`Falha no upload de ${file.name}: ${data.error?.message ?? `HTTP ${response.status}`}`);
  return data.secure_url;
}

export function ImageUploader({
  value,
  onChange,
  onUploadingChange,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const [uploading, setUploading] = useState(0);
  useEffect(() => onUploadingChange?.(uploading > 0), [uploading, onUploadingChange]);
  const [manualUrl, setManualUrl] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files).slice(0, MAX_IMAGES - value.length);
    const tooBig = selected.filter((file) => file.size > MAX_BYTES);
    if (tooBig.length) toast.error(`Imagem acima de 10 MB ignorada: ${tooBig.map((f) => f.name).join(", ")}`);
    const valid = selected.filter((file) => file.size <= MAX_BYTES);

    setUploading(valid.length);
    let urls = value;
    for (const file of valid) {
      try {
        urls = [...urls, await uploadToCloudinary(file)];
        onChange(urls);
      } catch (error) {
        toast.error((error as Error).message);
      } finally {
        setUploading((count) => count - 1);
      }
    }
    if (input.current) input.current.value = "";
  };

  const addManual = () => {
    const url = manualUrl.trim();
    if (!/^https?:\/\//.test(url)) {
      toast.error("Informe uma URL começando com https://");
      return;
    }
    onChange([...value, url]);
    setManualUrl("");
  };

  const makePrimary = (index: number) => onChange([value[index], ...value.filter((_, i) => i !== index)]);

  return (
    <div className="image-uploader">
      <div className="image-grid">
        {value.map((url, index) => (
          <figure key={url + index} className={index === 0 ? "primary" : ""}>
            <img src={imageUrl(url, 240)} alt="" />
            <figcaption>
              {index === 0 ? (
                <span>principal</span>
              ) : (
                <button type="button" onClick={() => makePrimary(index)} aria-label="Tornar principal">
                  <ArrowUp size={13} /> principal
                </button>
              )}
              <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label="Remover imagem">
                <X size={13} />
              </button>
            </figcaption>
          </figure>
        ))}
        {value.length < MAX_IMAGES && (
          <button type="button" className="image-add" onClick={() => input.current?.click()} disabled={uploading > 0}>
            <ImagePlus size={22} />
            <span>{uploading > 0 ? `Enviando ${uploading}...` : "Enviar imagens"}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => addFiles(e.target.files)} />
      <small className="muted">JPG, PNG, WebP ou AVIF, até 10 MB. A loja entrega as imagens otimizadas (WebP/AVIF) automaticamente.</small>
      <div className="image-manual">
        <input value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} placeholder="ou cole a URL de uma imagem" />
        <button type="button" className="button button-outline" onClick={addManual} disabled={!manualUrl.trim()}>
          Adicionar URL
        </button>
      </div>
    </div>
  );
}
