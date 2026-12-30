import { ChevronRight, Megaphone } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { promotionService } from '../../services/api.js';

const pageKeyForPath = (pathname) => {
  const first = String(pathname || '/').split('/').filter(Boolean)[0] || 'home';
  if (['hotels', 'flights', 'destinations', 'offers', 'recommendations', 'about', 'contact'].includes(first)) {
    return first;
  }
  if (pathname === '/') return 'home';
  return 'other';
};

const isExternal = (url) => /^https?:\/\//i.test(String(url || ''));

export const PromoBar = () => {
  const location = useLocation();
  const pageKey = useMemo(() => pageKeyForPath(location.pathname), [location.pathname]);
  const [promotions, setPromotions] = useState([]);
  const [index, setIndex] = useState(0);

  const load = useCallback(async () => {
    try {
      const response = await promotionService.active({ page: pageKey });
      setPromotions(response.data || []);
    } catch {
      setPromotions([]);
    }
  }, [pageKey]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const refresh = () => load();
    const onStorage = (event) => {
      if (event.key === 'yi_promotions_rev') refresh();
    };
    window.addEventListener('yi:promotions-updated', refresh);
    window.addEventListener('storage', onStorage);
    const timer = window.setInterval(refresh, 45000);
    return () => {
      window.removeEventListener('yi:promotions-updated', refresh);
      window.removeEventListener('storage', onStorage);
      window.clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    setIndex(0);
  }, [promotions.length]);

  useEffect(() => {
    if (promotions.length < 2) return undefined;
    const duration = Math.max(3, Number(promotions[index % promotions.length]?.displayDuration) || 7);
    const timer = window.setTimeout(() => {
      setIndex((value) => (value + 1) % promotions.length);
    }, duration * 1000);
    return () => window.clearTimeout(timer);
  }, [promotions, index]);

  if (promotions.length === 0) return null;

  const current = promotions[index % promotions.length];
  const content = (
    <span className="flex min-w-0 items-center justify-center gap-2">
      <Megaphone className="h-3.5 w-3.5 shrink-0 opacity-90" />
      <span className="truncate text-[12px] font-semibold sm:text-[13px]">{current.message}</span>
      {current.linkUrl && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />}
    </span>
  );

  return (
    <div
      className="relative px-4 py-2"
      style={{ backgroundColor: current.backgroundColor || '#0B2545', color: current.textColor || '#E0F2FE' }}
      data-testid="promo-bar"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3">
        {isExternal(current.linkUrl) ? (
          <a
            href={current.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 rounded-md px-1 py-0.5 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            {content}
          </a>
        ) : current.linkUrl ? (
          <Link
            to={current.linkUrl}
            className="min-w-0 rounded-md px-1 py-0.5 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            {content}
          </Link>
        ) : (
          content
        )}
        {promotions.length > 1 && (
          <div className="hidden shrink-0 items-center gap-1 sm:flex" aria-label="Promotions">
            {promotions.map((promotion, dotIndex) => (
              <button
                key={promotion._id}
                type="button"
                onClick={() => setIndex(dotIndex)}
                className={`h-1.5 rounded-full transition-all ${
                  dotIndex === index ? 'w-4 bg-current opacity-90' : 'w-1.5 bg-current opacity-40'
                }`}
                aria-label={`Promotion ${dotIndex + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
