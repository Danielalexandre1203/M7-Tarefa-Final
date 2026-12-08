import { useState } from 'react';

export const FALLBACK_COVER = `${import.meta.env.BASE_URL}cover-fallback.svg`;

/**
 * Imagem com fallback: se o URL faltar ou falhar a carregar, mostra uma capa genérica.
 * (Usar com key={src} para reiniciar o estado quando o URL muda.)
 */
export default function CoverImage({ src, alt, size = 250, className }) {
  const [failed, setFailed] = useState(false);
  const url = !src || failed ? FALLBACK_COVER : src;

  return (
    <img
      className={className}
      src={url}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
