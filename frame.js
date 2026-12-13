// Blended Addressbar content sampler.
// Loaded by blended-bar.uc.js into the active content process on demand.

(() => {
  'use strict';

  try {
    if (content.__blended_addressbar_frame_inited && typeof content.__blended_addressbar_sample === 'function') {
      const sample = content.__blended_addressbar_sample;
      if (typeof sample === 'function') sample(true);
      return;
    }

    const MESSAGE_NAME = 'blended-addressbar:persistent-theme';
    const PIXEL_SAMPLE_WIDTH = 256;
    const PIXEL_SAMPLE_HEIGHT = 8;
    const MIN_PAINT_SAMPLE_INTERVAL_MS = 32;
    const POST_LOAD_PAINT_SAMPLE_WINDOW_MS = 3000;
    const { getDominantSampleColor } = BlendedAddressbarModule;
    const SAMPLE_TOP_Y = 3;
    let lastKey = '';
    let debounceTimer = 0;
    let forceNextSample = false;
    let lastRescheduleAt = 0;
    let lastPaintSampleAt = 0;
    let postLoadPaintSampleUntil = 0;
    let pixelCanvas = null;
    let pixelCtx = null;

    function ensureCanvas() {
      if (pixelCanvas && pixelCtx) return true;

      try {
        pixelCanvas = content.document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
        pixelCanvas.width = PIXEL_SAMPLE_WIDTH;
        pixelCanvas.height = PIXEL_SAMPLE_HEIGHT;
        pixelCtx = pixelCanvas.getContext('2d', { willReadFrequently: true });
        return !!pixelCtx;
      } catch {
        pixelCanvas = null;
        pixelCtx = null;
        return false;
      }
    }

    function normalizeColor(color) {
      if (!color || typeof color !== 'string' || !ensureCanvas()) return null;

      try {
        pixelCtx.clearRect(0, 0, 1, 1);
        pixelCtx.fillStyle = 'rgba(0, 0, 0, 0)';
        pixelCtx.fillStyle = color.trim();
        pixelCtx.fillRect(0, 0, 1, 1);
        const data = pixelCtx.getImageData(0, 0, 1, 1).data;
        if (data[3] === 0) return null;
        return `rgb(${data[0]}, ${data[1]}, ${data[2]})`;
      } catch {
        return null;
      }
    }

    function parseRgb(color) {
      const match = String(color || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
      return match ? { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) } : null;
    }

    function readableForeground(bg) {
      const rgb = parseRgb(bg);
      if (!rgb) return null;
      const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
      return luminance > 0.55 ? 'rgba(11, 13, 16, 0.92)' : 'rgba(245, 247, 251, 0.96)';
    }

    function isBlankBackground(color) {
      if (!color || color === 'transparent') return true;

      const match = String(color).match(/rgba\(([^)]+)\)/);
      if (!match) return false;

      const parts = match[1].split(',').map(part => parseFloat(part.trim()));
      return parts.length === 4 && parts[3] === 0;
    }

    function pickMetaThemeColor(doc) {
      const metas = doc.querySelectorAll('meta[name="theme-color" i]');
      let fallback = null;

      for (const meta of metas) {
        const value = meta.getAttribute('content');
        if (!value) continue;

        const media = meta.getAttribute('media');
        if (!media) {
          fallback ||= value;
          continue;
        }

        try {
          if (content.matchMedia(media).matches) return value;
        } catch {}
      }

      return fallback;
    }

    function readTopEdgePixel() {
      try {
        const width = content.innerWidth | 0;
        const height = content.innerHeight | 0;
        if (width <= 0 || height <= 0 || !ensureCanvas() || !pixelCtx.drawWindow) return null;

        const sampleWidth = Math.min(width, PIXEL_SAMPLE_WIDTH);
        const sampleHeight = Math.min(height, PIXEL_SAMPLE_HEIGHT);
        pixelCanvas.width = sampleWidth;
        pixelCanvas.height = sampleHeight;
        pixelCtx.save();
        try {
          pixelCtx.scale(sampleWidth / width, 1);
          pixelCtx.drawWindow(content, content.scrollX, content.scrollY,
            width, sampleHeight, 'rgba(0, 0, 0, 0)');
        } finally {
          pixelCtx.restore();
        }
        const data = pixelCtx.getImageData(0, 0, sampleWidth, sampleHeight).data;
        const color = getDominantSampleColor(data);
        return color ? `rgb(${color.r}, ${color.g}, ${color.b})` : null;
      } catch {
        return null;
      }
    }

    function readElementBackground(view, element) {
      if (!view || !element) return null;
      const style = view.getComputedStyle(element);
      if (!isBlankBackground(style.backgroundColor)) return style.backgroundColor;
      return null;
    }

    function readAncestorBackground(doc, view) {
      try {
        const width = content.innerWidth | 0;
        if (width <= 0 || content.innerHeight <= 0) return null;

        let element = doc.elementFromPoint(Math.floor(width / 2), SAMPLE_TOP_Y);
        for (let step = 0; element && step < 12; step++) {
          const bg = readElementBackground(view, element);
          if (bg) return bg;
          element = element.parentElement;
        }
      } catch {}

      return null;
    }

    function readTheme() {
      const doc = content.document;
      const view = doc?.defaultView;
      const body = doc?.body || null;
      const root = doc?.documentElement || null;
      if (!doc || !view || !root) return { bg: null, fg: null, source: 'unavailable' };

      const bodyStyle = body ? view.getComputedStyle(body) : null;
      const rootStyle = view.getComputedStyle(root);
      let bg = readTopEdgePixel();
      let source = bg ? 'pixel-top-edge' : '';

      if (!bg) {
        bg = normalizeColor(pickMetaThemeColor(doc));
        source = bg ? 'theme-color' : source;
      }

      if (!bg && bodyStyle && !isBlankBackground(bodyStyle.backgroundColor)) {
        bg = bodyStyle.backgroundColor;
        source = 'body';
      }

      if (!bg && rootStyle && !isBlankBackground(rootStyle.backgroundColor)) {
        bg = rootStyle.backgroundColor;
        source = 'html';
      }

      if (!bg) {
        bg = readAncestorBackground(doc, view);
        source = bg ? 'top-visible' : source;
      }

      const fg = readableForeground(bg);

      return { bg, fg, source: source || 'empty' };
    }

    function sample(force = false) {
      const theme = readTheme();
      const href = content.location?.href || '';
      const key = `${href}|${theme.bg || ''}|${theme.fg || ''}|${theme.source || ''}`;
      if (!force && key === lastKey) return;

      lastKey = key;
      sendAsyncMessage(MESSAGE_NAME, {
        bg: theme.bg,
        fg: theme.fg,
        href,
        source: theme.source
      });
    }
    content.__blended_addressbar_sample = sample;

    const SCROLL_FAST_INTERVAL_MS = 50;
    const SCROLL_SLOW_INTERVAL_MS = 100;
    const SCROLL_SNAPSHOT_INTERVAL_MS = 125;
    const SCROLL_FAST_SPEED = 0.75; // CSS pixels per millisecond
    const scrollDocument = content.document;
    let scrollProbeId = 0;
    let lastScrollPosition = null;
    let lastScrollSampleAt = -Infinity;
    let lastScrollColor = '';
    let scrollNeedsSnapshot = false;
    let scrollSampleTimer = 0;
    let scrollSampleDueAt = 0;

    function sampleScrollTheme() {
      scrollSampleTimer = 0;
      if (!scrollProbeId || content.document !== scrollDocument
        || scrollDocument.hidden || scrollDocument.readyState !== 'complete') return;

      lastScrollSampleAt = content.performance.now();
      const bg = readTopEdgePixel();
      scrollNeedsSnapshot = !bg;
      const href = content.location?.href || '';
      const colorKey = `${href}|${bg}`;
      if (bg && colorKey === lastScrollColor) return;
      lastScrollColor = colorKey;
      sendAsyncMessage(MESSAGE_NAME, {
        bg, fg: readableForeground(bg), href, source: 'pixel-top-edge', scrollProbeId
      });
    }

    function onScroll(event) {
      const target = event.target === scrollDocument ? scrollDocument.scrollingElement : event.target;
      if (!target || scrollDocument.hidden || scrollDocument.readyState !== 'complete') return;

      const now = content.performance.now();
      const { scrollLeft: x, scrollTop: y } = target;
      const previous = lastScrollPosition;
      const speed = previous?.target === target
        ? Math.hypot(x - previous.x, y - previous.y) / Math.max(1, now - previous.time)
        : 0;
      lastScrollPosition = { target, x, y, time: now };

      const interval = scrollNeedsSnapshot ? SCROLL_SNAPSHOT_INTERVAL_MS
        : speed >= SCROLL_FAST_SPEED ? SCROLL_FAST_INTERVAL_MS : SCROLL_SLOW_INTERVAL_MS;
      const dueAt = Math.max(now, lastScrollSampleAt + interval);
      if (scrollSampleTimer && scrollSampleDueAt <= dueAt) return;
      if (scrollSampleTimer) content.clearTimeout(scrollSampleTimer);
      scrollSampleDueAt = dueAt;
      scrollSampleTimer = content.setTimeout(sampleScrollTheme, dueAt - now);
    }

    function stopScrollProbe(event) {
      if (event.target === scrollDocument) setScrollProbe(0);
    }

    function setScrollProbe(id) {
      if (id === scrollProbeId) return;
      if (id && scrollDocument.readyState !== 'complete') return;
      scrollProbeId = id;
      if (id) {
        scrollDocument.addEventListener('scroll', onScroll, { capture: true, passive: true });
        content.addEventListener('pagehide', stopScrollProbe);
      } else {
        scrollDocument.removeEventListener('scroll', onScroll, true);
        content.removeEventListener('pagehide', stopScrollProbe);
      }
      if (scrollSampleTimer) content.clearTimeout(scrollSampleTimer);
      scrollSampleTimer = 0;
      lastScrollSampleAt = -Infinity;
      lastScrollPosition = null;
      lastScrollColor = '';
      scrollNeedsSnapshot = false;
    }
    content.__blended_addressbar_set_scroll_probe = setScrollProbe;

    function debouncedSample(force = false) {
      if (content.document.readyState === 'loading') {
        sampleAfterPaint();
        return;
      }
      forceNextSample ||= force === true;
      if (debounceTimer) return;
      debounceTimer = content.setTimeout(() => {
        debounceTimer = 0;
        const force = forceNextSample;
        forceNextSample = false;
        sample(force);
      }, 250);
    }

    function startObserving() {
      const doc = content.document;
      if (!doc?.documentElement || !doc.body) {
        content.setTimeout(startObserving, 150);
        return;
      }

      const THEME_ATTRS = [
        'class',
        'style',
        'theme',
        'color-scheme',
        'data-theme',
        'data-mode',
        'data-bs-theme',
        'data-color-scheme',
        'data-color-mode',
        'data-dark-mode',
        'data-prefers-color-scheme'
      ];

      const observer = new content.MutationObserver(debouncedSample);
      observer.observe(doc.documentElement, { attributes: true, attributeFilter: THEME_ATTRS });
      observer.observe(doc.body, { attributes: true, attributeFilter: THEME_ATTRS });
      content.__blended_addressbar_observer = observer;

      if (doc.head) {
        const headObserver = new content.MutationObserver(debouncedSample);
        headObserver.observe(doc.head, {
          attributes: true,
          attributeFilter: ['href', 'content', 'media', 'disabled'],
          characterData: true,
          childList: true,
          subtree: true
        });
        content.__blended_addressbar_head_observer = headObserver;
      }
    }

    let paintFrame = 0;
    let paintTimer = 0;

    function sampleAfterPaint() {
      if (paintTimer) return;
      const run = () => {
        if (!paintTimer) return;
        content.clearTimeout(paintTimer);
        content.cancelAnimationFrame?.(paintFrame);
        paintTimer = 0;
        paintFrame = 0;
        sample(true);
      };
      paintTimer = content.setTimeout(run, 100);
      if (typeof content.requestAnimationFrame === 'function') {
        paintFrame = content.requestAnimationFrame(() => {
          paintFrame = content.requestAnimationFrame(run);
        });
      }
    }

    function onPaint() {
      const now = Date.now();
      if (content.document.readyState === 'complete' && now >= postLoadPaintSampleUntil) return;
      if (now - lastPaintSampleAt < MIN_PAINT_SAMPLE_INTERVAL_MS) return;
      lastPaintSampleAt = now;
      sample(false);
    }

    function rescheduleLoad() {
      const now = Date.now();
      if (now - lastRescheduleAt < 500) return;

      lastRescheduleAt = now;
      postLoadPaintSampleUntil = now + POST_LOAD_PAINT_SAMPLE_WINDOW_MS;
      sampleAfterPaint();
      content.setTimeout(() => sample(true), 2000);
    }

    if (content.document.readyState === 'loading') {
      content.document.addEventListener('DOMContentLoaded', sampleAfterPaint, {
        capture: true,
        once: true
      });
    }
    sampleAfterPaint();

    // CSS media queries can repaint without mutating DOM or metadata. Force a
    // message so chrome can also refresh its pixel fallback when needed.
    content.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => debouncedSample(true));
    startObserving();
    content.addEventListener('MozAfterPaint', onPaint, { capture: true });
    content.addEventListener('load', rescheduleLoad, { capture: true });
    content.addEventListener('pageshow', rescheduleLoad, { capture: true });
    content.__blended_addressbar_frame_inited = true;
  } catch (error) {
    try {
      console.error('[blended-addressbar frame] init failed:', error);
    } catch {}
  }
})();
