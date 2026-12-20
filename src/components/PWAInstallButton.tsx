import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../pwa/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg border border-[#E6B85C]/40 bg-[#251938] px-3.5 py-2 text-xs font-semibold text-[#FFD166] transition-colors hover:bg-[#33224c] focus-visible:outline-2 focus-visible:outline-[#FFD166] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E6B85C]/35 bg-[#251938] px-3.5 py-2 text-xs font-semibold text-[#F6EBD4] transition-colors hover:bg-[#33224c] focus-visible:outline-2 focus-visible:outline-[#FFD166] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Install App
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-xl border border-[#E6B85C]/40 bg-[#1B132A] p-6 shadow-2xl">
              <h3 className="font-display text-xl tracking-wide text-[#FFD166]">
                Install on iPhone or iPad
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#F6EBD4]/85">
                1. Tap the <strong className="text-[#FFD166]">Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong className="text-[#FFD166]">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#F25444] py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#ff6657]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
