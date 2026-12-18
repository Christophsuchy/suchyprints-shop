import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import ReferenceGallery, { useReferences } from "./ReferenceGallery";

// Eigene Seite für bereits gedruckte Teile (Kundenprojekte, v. a. Ersatzteile) – getrennt vom Anfrage-Formular.
export default function Umgesetzt() {
  const refs = useReferences();
  return (
    <div style={{ fontFamily: "'Inter', sans-serif", minHeight: "100vh", background: "#F7F4EF", color: "#2B2E4A" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "40px 20px 80px" }}>
        <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#7A7A82", fontSize: 13.5, textDecoration: "none", marginBottom: 26 }}>
          <ArrowLeft size={15} /> Zurück zum Shop
        </Link>
        <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 30, margin: "0 0 8px" }}>Schon gedruckt</h1>
        <p style={{ color: "#5C5763", fontSize: 14.5, lineHeight: 1.6, margin: "0 0 24px" }}>
          Ersatzteile und Sonderanfertigungen, die wir bereits für Kunden umgesetzt haben. Tipp auf ein Foto für mehr Bilder und Details.
        </p>
        <ReferenceGallery />
        {!refs.length && (
          <p style={{ color: "#7A7A82", fontSize: 14, margin: "0 0 26px" }}>Hier erscheinen bald die ersten umgesetzten Projekte.</p>
        )}
        <div style={{ background: "#fff", border: "1px solid #E4DFD6", borderRadius: 16, padding: "20px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <p style={{ fontWeight: 600, margin: 0, fontFamily: "'Space Grotesk', sans-serif" }}>Dein Teil ist nicht dabei?</p>
            <p style={{ color: "#7A7A82", fontSize: 13.5, margin: "4px 0 0" }}>Schick uns ein Foto und die Maße – wir bauen es dir nach.</p>
          </div>
          <Link to="/anfrage" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "linear-gradient(135deg, #C97A4E, #82431F)", color: "#fff", borderRadius: 999, padding: "11px 20px", fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
            <Send size={14} /> Anfrage stellen
          </Link>
        </div>
      </div>
    </div>
  );
}
