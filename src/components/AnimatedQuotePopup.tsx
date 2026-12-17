import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Quote, X, Heart } from "lucide-react";
import DayNestMascot from "./DayNestMascot";

interface Props {
  quote: string;
  author: string;
  onClose: () => void;
}

export default function AnimatedQuotePopup({ quote, author, onClose }: Props) {
  const [closing, setClosing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement as HTMLElement | null;

    dialog.showModal();
    closeRef.current?.focus();

    return () => {
      dialog.close();
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    if (!closing) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const timer = window.setTimeout(onClose, reducedMotion ? 0 : 3050);

    return () => window.clearTimeout(timer);
  }, [closing, onClose]);

  const dismiss = () => {
    setClosing(true);
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="dn-quote-heading"
      className={`dn-quote-dialog ${closing ? "dn-quote-closing" : ""}`}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          dismiss();
        }
      }}
    >
      <div className="dn-quote-scene">
        <div className="dn-quote-animal dn-quote-cat">
          <DayNestMascot kind="cat" animated={false} sparkles={false} />
          <span className="dn-quote-paw" />
        </div>

        <div className="dn-quote-card">
          <button
            ref={closeRef}
            type="button"
            className="dn-quote-close"
            aria-label="Close motivational quote"
            onClick={dismiss}
          >
            <X size={18} />
          </button>

          <div className="dn-quote-icon">
            <Quote size={25} />
          </div>

          <h2 id="dn-quote-heading">A little motivation for you</h2>

          <p className="dn-quote-message">&ldquo;{quote}&rdquo;</p>

          <p className="dn-quote-author">— {author}</p>

          <div className="dn-quote-encouragement">
            <Heart size={15} />
            Keep growing, one day at a time.
          </div>

          <button
            type="button"
            className="dn-btn-primary dn-quote-continue"
            onClick={dismiss}
          >
            Let's make today beautiful
          </button>
        </div>

        <div className="dn-quote-animal dn-quote-capybara">
          <DayNestMascot kind="capybara" animated={false} sparkles={false} />
          <span className="dn-quote-paw" />
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
