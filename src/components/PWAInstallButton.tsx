import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, ExternalLink, Share, Smartphone, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { KararLeafMark } from './Icons';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const isInIframe =
    typeof window !== 'undefined' && (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      <motion.button
        type="button"
        onClick={() => void handleClick()}
        whileHover={{ scale: 1.04, y: -1 }}
        whileTap={{ scale: 0.96 }}
        transition={SPRING_BOUNCY}
        title="Install Karar Matab App on Mobile or Computer"
        aria-label="Install App"
        className="inline-flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-3 sm:pr-3.5 py-1 sm:py-1.5 rounded-full bg-[#054626] hover:bg-[#075E34] text-white border border-[#E5C143]/60 shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white border border-[#4ADE80]/80 flex items-center justify-center p-0.5 shrink-0 shadow-2xs">
          <KararLeafMark className="w-full h-full" />
        </span>
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5CE68B] shrink-0 stroke-[2.4]" />
        <span className="text-xs sm:text-[13px] font-bold tracking-tight leading-none">
          Install App
        </span>
      </motion.button>

      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-guide-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: EASE_PRO }}
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200"
            >
              <div className="px-5 py-4 bg-[#064E2B] text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center p-0.5 shrink-0">
                    <KararLeafMark className="w-full h-full" />
                  </span>
                  <h3 id="install-guide-title" className="text-base font-bold">
                    Install Karar Matab App
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="p-1 hover:bg-white/10 rounded cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-sm text-stone-700">
                {isIOS ? (
                  <div className="p-3.5 rounded-xl bg-[#F4F8F5] border border-[#064E2B]/15 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-[#064E2B]">
                      <Share className="w-4 h-4 shrink-0" />
                      <span>Install on iPhone / iPad (Safari)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-stone-700">
                      <li>
                        Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                      </li>
                      <li>
                        Scroll down and tap <strong>Add to Home Screen</strong>.
                      </li>
                      <li>
                        Tap <strong>Add</strong> to install Karar Matab on your home screen.
                      </li>
                    </ol>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#F4F8F5] border border-[#064E2B]/15 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-[#064E2B]">
                      <Smartphone className="w-4 h-4 shrink-0" />
                      <span>Install on Android Mobile or Computer</span>
                    </div>
                    {isInIframe ? (
                      <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                        Preview frame ke andar browser direct install prompt block karta hai. Neeche{' '}
                        <strong>Open in Browser Tab</strong> dabayein, phir address bar ya{' '}
                        <strong>⋮ Menu &rarr; Install App / Add to Home Screen</strong> par click karein.
                      </p>
                    ) : (
                      <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-stone-700">
                        <li>
                          Chrome / Edge ke top address bar mein <strong>Install</strong> icon par click karein, ya browser{' '}
                          <strong>⋮ Menu</strong> kholein.
                        </li>
                        <li>
                          <strong>Install Karar Matab</strong> ya <strong>Add to Home Screen</strong> select karein.
                        </li>
                      </ol>
                    )}
                  </div>
                )}

                {currentUrl && (
                  <div className="flex flex-wrap gap-2">
                    {isInIframe && (
                      <a
                        href={currentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#064E2B] hover:bg-[#053D21] text-white text-xs font-bold transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open in Browser Tab</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy App Link</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="anim-button-cycle w-full py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>Offline Mode — Cached storefront ready</span>
    </div>
  );
}
