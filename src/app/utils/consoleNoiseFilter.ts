const NOISY_SCRIPT_PATTERNS = [
  'chrome-extension://',
  'moz-extension://',
  'safari-web-extension://',
  'zotero',
  'singlefile',
  'translateweb',
  'messaging_inject',
  'messaginggeneric',
  'progresswindow_inject',
  'itemsaver',
  'pagesaving',
  'schema.js',
  'http.js',
  'inject.js',
  'utilities.js',
] as const;

const toLowerText = (value: unknown) => String(value ?? '').toLowerCase();

const hasNoisyPattern = (text: string) =>
  NOISY_SCRIPT_PATTERNS.some((pattern) => text.includes(pattern));

const fromExtension = (input: unknown) => {
  const text = toLowerText(input);
  if (!text) return false;
  return hasNoisyPattern(text);
};

const shouldIgnoreErrorEvent = (event: ErrorEvent) => {
  const message = toLowerText(event.message);
  const filename = toLowerText(event.filename);
  const stack = toLowerText(event.error?.stack);

  return fromExtension(filename) || fromExtension(message) || fromExtension(stack);
};

const shouldIgnoreRejection = (event: PromiseRejectionEvent) => {
  const reasonText = toLowerText(event.reason?.stack || event.reason?.message || event.reason);
  return fromExtension(reasonText);
};

export const installConsoleNoiseFilter = () => {
  if (typeof window === 'undefined') return;

  window.addEventListener(
    'error',
    (event) => {
      if (!shouldIgnoreErrorEvent(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );

  window.addEventListener('unhandledrejection', (event) => {
    if (!shouldIgnoreRejection(event)) return;
    event.preventDefault();
  });
};
