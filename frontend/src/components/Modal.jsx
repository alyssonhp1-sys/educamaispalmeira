export default function Modal({ title, color = "#333", onClose, children, footer, large }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`modal ${large ? "lg" : ""}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-h" style={{ background: color }}>
          <span>{title}</span>
          <button className="icon-btn" onClick={onClose}><i className="fas fa-times" /></button>
        </div>
        <div className="modal-b">{children}</div>
        {footer ? <div className="modal-f">{footer}</div> : null}
      </div>
    </div>
  );
}
