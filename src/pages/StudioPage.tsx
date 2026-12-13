import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router';
import type { PackshotView } from '../components/commerce/packshots';
import { isProductId, getProduct } from '../data/products';
import { useExperience } from '../experience/context';
import { packshot } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';

declare global {
  interface Window {
    __studio?: { frames: () => number; fonts: () => boolean; models: () => number };
  }
}

/**
 * Development-only page used by scripts/render-packshots.mjs: one bottle in the
 * studio framing, nothing else on screen. Not routed in production builds.
 */
export function StudioPage() {
  const [params] = useSearchParams();
  const { engine } = useExperience();
  const ref = useRef<HTMLElement>(null);
  const id = params.get('product') ?? 'serum';
  const view = (params.get('view') ?? 'front') as PackshotView;
  const product = getProduct(isProductId(id) ? id : 'serum');
  const scene = useMemo(() => packshot(product, view), [product, view]);
  useScene(ref, scene, true);

  useEffect(() => {
    if (!engine) return;
    window.__studio = {
      frames: () => engine.frameCount,
      fonts: () => engine.hasFonts,
      models: () => engine.modelsReady,
    };
  }, [engine]);

  return <main ref={ref} className="studio" />;
}
