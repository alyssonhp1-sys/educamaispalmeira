import { useEffect } from "react";

export default function Modal({ title, color = "#333", onClose, children, footer, large }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.classList.add("modal-open");
    document.body.style.overflow = "hidden";
    return () => {
      document.body.classList.remove("modal-open");
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div className="overlay" onClick={onClose}>
      <div className={`modal ${large ? "lg" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-h" style={{ background: color }}>
          <span>{title}</span>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Fechar"><i className="fas fa-times" /></button>
        </div>
        <div className="modal-b">{children}</div>
        {footer ? <div className="modal-f">{footer}</div> : null}
      </div>
    </div>
  );
}
