import { useState } from "react";

/**
 * Logo da loja. Coloque o arquivo em frontend/client/public/logo.png.
 * Enquanto ele não existir, mostra o monograma "M³" no lugar da imagem.
 */
export function Logo({ alt = "M³ Technology" }: { alt?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="logo-fallback" aria-label={alt}>M³</span>;
  return <img src="/logo.png" alt={alt} onError={() => setFailed(true)} />;
}
