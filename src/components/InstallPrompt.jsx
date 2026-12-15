import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { storage } from '../lib/hooks.js';

const DISMISS_KEY = 'sc-install-dismissed';

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIos = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent) && !window.MSStream;

/**
 * Android/desktop Chrome: a one-tap "Install" button using the browser's prompt.
 * iPhone/iPad: a short Safari "Add to Home Screen" guide.
 * Hidden once installed or dismissed.
 */
export default function InstallPrompt({ alwaysShowGuide = false }) {
  const [deferred, setDeferred] = useState(null);
  const [dismissed, setDismissed] = useState(() => storage.get(DISMISS_KEY, false));
  const [installed, setInstalled] = useState(isStandalone());

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;
  if (dismissed && !alwaysShowGuide) return null;

  const dismiss = () => {
    storage.set(DISMISS_KEY, true);
    setDismissed(true);
  };

  if (deferred) {
    return (
      <div className="card mb-5 flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Icon name="download" size={20} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold">Install StudyCircle</p>
          <p className="text-[13px] text-ink-muted">Open it from your home screen like an app.</p>
        </div>
        <button
          type="button"
          className="btn-primary min-h-[40px] px-3 text-sm"
          onClick={async () => {
            deferred.prompt();
            await deferred.userChoice.catch(() => null);
            setDeferred(null);
          }}
        >
          Install
        </button>
        {!alwaysShowGuide && (
          <button type="button" onClick={dismiss} aria-label="Dismiss" className="flex h-10 w-8 items-center justify-center text-ink-faint">
            <Icon name="x" size={18} />
          </button>
        )}
      </div>
    );
  }

  if (!isIos() && !alwaysShowGuide) return null;

  return (
    <div className="card mb-5 flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Icon name="phone" size={20} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold">Add StudyCircle to your home screen</p>
          <p className="text-[13px] text-ink-muted">It opens full screen, like a normal app.</p>
        </div>
        {!alwaysShowGuide && (
          <button type="button" onClick={dismiss} aria-label="Dismiss" className="-mr-1 -mt-1 flex h-10 w-8 items-center justify-center text-ink-faint">
            <Icon name="x" size={18} />
          </button>
        )}
      </div>
      <ol className="ml-5 flex list-decimal flex-col gap-1.5 text-sm leading-relaxed text-ink-soft">
        <li>
          On iPhone, open this page in <strong className="text-ink">Safari</strong>.
        </li>
        <li>
          Tap the <strong className="text-ink">Share</strong> button{' '}
          <Icon name="share" size={15} className="inline -translate-y-0.5 text-brand" /> at the bottom of the screen.
        </li>
        <li>
          Scroll down, tap <strong className="text-ink">Add to Home Screen</strong>, then <strong className="text-ink">Add</strong>.
        </li>
      </ol>
      <p className="text-[13px] text-ink-muted">
        On Android, open the Chrome menu (⋮) and tap <strong className="text-ink-soft">Install app</strong>.
      </p>
    </div>
  );
}
