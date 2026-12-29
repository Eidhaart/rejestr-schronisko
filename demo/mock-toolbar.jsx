import { store, set } from "./store";
import { toast } from "./toast";
// same buttons as app/druk/PrintToolbar.jsx; flipping a toggle re-renders the
// print page from the data again, like the real one reloads from the server
export default function PrintToolbar({ toggles = [] }) {
  const flip = (key, value) => set({ print: { ...store.state.print, params: { ...store.state.print.params, [key]: value } } });
  const doPrint = () => { try { window.print(); } catch {} toast("W prawdziwej aplikacji otwiera się tu okno drukowania (albo zapis do PDF)."); };
  return (
    <div className="no-print" style={bar}>
      <span style={{ fontSize: 13, color: "#57534e" }}>Dokument gotowy.</span>
      {toggles.map((t) => (
        <div key={t.key} style={seg}>
          <button onClick={() => flip(t.key, "1")} style={t.on ? segOn : segOff}>{t.labelOn}</button>
          <button onClick={() => flip(t.key, "0")} style={!t.on ? segOn : segOff}>{t.labelOff}</button>
        </div>
      ))}
      <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
        <button onClick={doPrint} style={primary}>Drukuj / Zapisz PDF</button>
        <button onClick={() => set({ print: null })} style={secondary}>Zamknij</button>
      </div>
    </div>
  );
}
const bar = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14, padding: "10px 18px", borderBottom: "1px solid #e7e5e4", background: "#fafaf9", fontFamily: "system-ui, sans-serif", position: "sticky", top: 0, zIndex: 10 };
const seg = { display: "flex", background: "#e7e5e4", borderRadius: 10, padding: 3, gap: 3 };
const segBase = { border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" };
const segOn = { ...segBase, background: "#fff", color: "#0f766e", boxShadow: "0 1px 2px rgba(0,0,0,.12)" };
const segOff = { ...segBase, background: "transparent", color: "#57534e" };
const primary = { background: "#0d9488", color: "#fff", border: "none", borderRadius: 10, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" };
const secondary = { background: "#fff", color: "#44403c", border: "1px solid #d6d3d1", borderRadius: 10, padding: "8px 14px", fontSize: 13, fontWeight: 500, cursor: "pointer" };
