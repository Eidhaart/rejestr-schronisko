// Demo "baza": everything lives in memory, the real app's screens read it
// through the same functions they use against Supabase.
import { defaultNext, todayISO, addMonths } from "../lib/care";

const listeners = new Set();
export const store = { state: null, version: 0 };
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const emit = () => { store.version++; listeners.forEach((f) => f(store.version)); window.__snap?.(); };
export const set = (patch) => { store.state = { ...store.state, ...patch }; emit(); };

const pad = (n) => String(n).padStart(2, "0");
const rel = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const newId = () => crypto?.randomUUID?.() || "id-" + Date.now() + "-" + Math.random().toString(36).slice(2);

const COLORS = ["#C98A4B", "#6B4F3A", "#D9B88F", "#8C8C8C", "#3D3D3D", "#B5651D", "#E2C9A0", "#7A5C45", "#A0522D"];
export function photo(i) {
  const c = COLORS[i % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${c}"/><g fill="#ffffff" opacity=".5" transform="translate(200 150) scale(.55) translate(-200 -150)"><ellipse cx="200" cy="180" rx="52" ry="42"/><ellipse cx="140" cy="128" rx="19" ry="26"/><ellipse cx="176" cy="94" rx="19" ry="26"/><ellipse cx="224" cy="94" rx="19" ry="26"/><ellipse cx="260" cy="128" rx="19" ry="26"/></g></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export function seed() {
  const gminas = [
    { id: "g-zie", name: "Zielona", code: "ZIE1" },
    { id: "g-les", name: "Leśna", code: "LES1" },
    { id: "g-pol", name: "Polna", code: "POL1" },
  ];
  const gn = (id) => gminas.find((g) => g.id === id).name;
  let k = 0;
  const A = (a, evs) => {
    const id = newId();
    const events = evs.map(([typ, d, opis = null, waga = null]) => {
      const data = rel(d);
      return { id: newId(), animal_id: id, typ, data, opis, waga, nastepny: defaultNext(typ, data), reminded_at: null, created_at: data };
    });
    return { id, gmina_name: gn(a.gmina_id), notatka: null, notatka_publiczna: false, data_adopcji: null, adoptujacy: null, zdjecie: photo(k++), photo_path: null, created_at: a.data_przyjecia, ...a, events };
  };
  const animals = [
    A({ imie: "Burek", plec: "samiec", gmina_id: "g-zie", chip: "616093900012345", data_przyjecia: rel(-140), status: "schronisko", opis: "Duży, rudy mieszaniec. Spokojny, lubi dzieci. Przyszedł bardzo chudy.", notatka: "Boi się burzy." },
      [["waga", -140, "Waga przy przyjęciu", 18.5], ["wscieklizna", -138, "Rabisin"], ["zakazne", -138, "Nobivac DHPPi+L"], ["zabieg", -120, "Kastracja"], ["pasozyty", -130, "Milbemax"], ["waga", -100, null, 19.2], ["waga", -70, null, 20.1], ["pchly", -40, "Bravecto"], ["waga", -40, null, 21.4], ["waga", -10, null, 22.0]]),
    A({ imie: "Kropka", plec: "samica", gmina_id: "g-les", chip: "616093900023456", data_przyjecia: rel(-60), status: "schronisko", opis: "Mała, czarna w białe łaty. Na początku nieśmiała." },
      [["waga", -60, "Waga przy przyjęciu", 12.0], ["wscieklizna", -58, "Rabisin"], ["pchly", -28, "Simparica"], ["pasozyty", -175, "Podane przed przyjęciem"], ["waga", -20, null, 12.4]]),
    A({ imie: "Reksio", plec: "samiec", gmina_id: "g-zie", chip: "616093900034567", data_przyjecia: rel(-200), status: "adopcja", data_adopcji: rel(-20), adoptujacy: "Jan Kowalski\nul. Przykładowa 1, 00-001 Przykładowo\ntel. 600 000 001", opis: "Średni, brązowy, bardzo wesoły." },
      [["waga", -200, null, 14.0], ["wscieklizna", -195, "Rabisin"], ["zakazne", -195, "Nobivac"], ["zabieg", -150, "Usunięcie kleszcza, opatrunek łapy"], ["waga", -30, null, 15.6]]),
    A({ imie: "Luna", plec: "samica", gmina_id: "g-pol", chip: "616093900045678", data_przyjecia: rel(-30), status: "schronisko", opis: "Młoda suczka, ok. 1 roku. Szara, krótka sierść." },
      [["waga", -30, "Waga przy przyjęciu", 8.1], ["wscieklizna", -28, "Rabisin"], ["zakazne", -28, "Nobivac"], ["pasozyty", -28, "Milbemax"], ["pchly", -5, "Bravecto"]]),
    A({ imie: "Fuks", plec: "samiec", gmina_id: "g-les", chip: "616093900056789", data_przyjecia: rel(-330), status: "schronisko", opis: "Starszy pies, siwy pyszczek. Lubi spacery." },
      [["waga", -330, null, 20.0], ["wscieklizna", -350, "Rabisin"], ["zakazne", -340, "Nobivac"], ["pasozyty", -200, "Milbemax"], ["pchly", -26, "Simparica"], ["waga", -200, null, 20.4], ["waga", -60, null, 20.9]]),
    A({ imie: "Saba", plec: "samica", gmina_id: "g-zie", chip: "616093900067890", data_przyjecia: rel(-15), status: "schronisko", opis: "Duża owczarkowata suka. Zna podstawowe komendy." },
      [["waga", -15, "Waga przy przyjęciu", 25.3], ["zabieg", -14, "Badanie ogólne przy przyjęciu"], ["pasozyty", -14, "Milbemax"]]),
    A({ imie: "Maks", plec: "samiec", gmina_id: "g-pol", chip: "616093900078901", data_przyjecia: rel(-400), status: "adopcja", data_adopcji: rel(-90), adoptujacy: "Anna Nowak\nul. Wzorcowa 5, 00-002 Przykładowo\ntel. 600 000 002", opis: "Czarny, w typie labradora." },
      [["waga", -400, null, 28.0], ["wscieklizna", -390, "Rabisin"], ["waga", -100, null, 30.1]]),
    A({ imie: "Tosia", plec: "samica", gmina_id: "g-zie", chip: "616093900089012", data_przyjecia: rel(-90), status: "schronisko", opis: "Mała, biszkoptowa. Kocha głaskanie." },
      [["waga", -90, null, 6.2], ["wscieklizna", -88, "Rabisin"], ["zakazne", -88, "Nobivac"], ["pasozyty", -88, "Milbemax"], ["pchly", -32, "Bravecto"], ["waga", -30, null, 6.8]]),
    A({ imie: "", plec: "nieznana", gmina_id: "g-les", chip: "", data_przyjecia: rel(-2), status: "schronisko", opis: "Szczeniak znaleziony przy drodze, ok. 3 miesięcy. Jeszcze bez imienia." },
      [["waga", -2, "Waga przy przyjęciu", 4.3]]),
  ];
  const sent = new Date(); sent.setDate(sent.getDate() - 1);
  return {
    session: null,
    gminas,
    animals,
    settings: { org_name: "Schronisko Przykładowe", gmina_widzi_adoptujacych: false, last_export_sent_at: sent.toISOString(), last_export_acknowledged_at: null },
    print: null,
  };
}
store.state = seed();

// --- the same rules as lib/data.js ---
export const orgName = (s) => s?.org_name || "Rejestr schroniska";
export const seesAdopters = (session, s) => !!session && (session.role === "admin" || !!s?.gmina_widzi_adoptujacych);
export function animalsFor(session, { gminaId = null, id = null } = {}) {
  const st = store.state;
  const showAdopter = seesAdopters(session, st.settings);
  return st.animals
    .filter((a) => (session.role === "gmina" ? a.gmina_id === session.gminaId : gminaId ? a.gmina_id === gminaId : true))
    .filter((a) => (id ? a.id === id : true))
    .slice()
    .sort((x, y) => (y.data_przyjecia || "").localeCompare(x.data_przyjecia || "") || (y.created_at || "").localeCompare(x.created_at || ""))
    .map((a) => {
      const out = { ...a, events: a.events.map((e) => ({ ...e })) };
      if (session.role === "gmina") {
        if (!a.notatka_publiczna) out.notatka = null;
        out.events = out.events.map(({ reminded_at, ...e }) => e);
      }
      if (!showAdopter) out.adoptujacy = null;
      return out;
    });
}
export { todayISO, addMonths };
