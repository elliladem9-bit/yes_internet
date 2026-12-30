import { useState } from 'react';
import { resolveMediaUrl } from '../../services/api.js';

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B2545"/><stop offset="0.55" stop-color="#133A63"/><stop offset="1" stop-color="#0284C7"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><circle cx="930" cy="150" r="70" fill="#F59E0B" opacity="0.85"/><path d="M0 620 C220 520 380 690 600 600 C820 510 1000 640 1200 560 L1200 800 L0 800 Z" fill="#F8FAFC" opacity="0.14"/><path d="M0 700 C260 620 460 760 720 680 C920 620 1080 700 1200 660 L1200 800 L0 800 Z" fill="#F8FAFC" opacity="0.1"/><text x="60" y="110" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="700">YES INTERNET</text><text x="60" y="158" fill="#bae6fd" font-family="Arial, Helvetica, sans-serif" font-size="24">Smart Travel Agency</text></svg>`
  );

export const SmartImage = ({ src, alt = '', className = '', fallbackSrc, loading = 'lazy', ...rest }) => {
  const [failed, setFailed] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);
  const resolvedSrc = resolveMediaUrl(src);
  const resolvedFallback = resolveMediaUrl(fallbackSrc);
  const initial = resolvedSrc || (resolvedFallback || FALLBACK_SVG);
  const finalSrc = failed
    ? 'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#E2E8F0"/><text x="50%" y="50%" text-anchor="middle" fill="#64748B" font-family="Arial" font-size="28">YES INTERNET</text></svg>`
      )
    : usedFallback || !resolvedSrc
    ? resolvedFallback || FALLBACK_SVG
    : resolvedSrc;

  const handleError = () => {
    if (!usedFallback && resolvedSrc) {
      setUsedFallback(true);
    } else {
      setFailed(true);
    }
  };

  return (
    <img
      src={finalSrc}
      alt={alt}
      className={className}
      loading={loading}
      onError={handleError}
      {...rest}
    />
  );
};
