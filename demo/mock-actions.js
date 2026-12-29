// Stand-ins for app/actions.js — same checks, same answers, only the
// database is a plain object in memory.
import { store, set, newId, todayISO } from "./store";
import { STATUSES, SEX, EVENT_TYPES, defaultNext, parseWeight } from "../lib/care";

const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const admin = () => store.state.session?.role === "admin";
const deny = { error: "Brak uprawnień." };
const st = () => store.state;

export async function login(code) {
  const c = (code || "").toString().trim().toUpperCase();
  if (c === "ADMIN") { set({ session: { role: "admin" } }); return { ok: true }; }
  const g = st().gminas.find((x) => x.code.toUpperCase() === c);
  if (!g) return { error: "Nieprawidłowy kod. Sprawdź i spróbuj ponownie." };
  set({ session: { role: "gmina", gminaId: g.id, gminaName: g.name } });
  return { ok: true };
}
export async function logout() { set({ session: null, print: null }); return { ok: true }; }

function readFields(fd) {
  const g = (k) => (fd.get(k) ?? "").toString().trim();
  const status = STATUSES.some((s) => s.id === g("status")) ? g("status") : "schronisko";
  const plec = SEX.some((s) => s.id === g("plec")) ? g("plec") : "nieznana";
  const adopted = status === "adopcja";
  return {
    data_przyjecia: isDate(g("data_przyjecia")) ? g("data_przyjecia") : null,
    gmina_id: g("gmina_id"), gmina_name: g("gmina_name"), chip: g("chip"), opis: g("opis"), imie: g("imie"),
    plec, status,
    data_adopcji: adopted && isDate(g("data_adopcji")) ? g("data_adopcji") : null,
    adoptujacy: adopted ? g("adoptujacy") || null : null,
    notatka: g("notatka") || null,
    notatka_publiczna: fd.get("notatka_publiczna") === "1",
  };
}
const checkFields = (f) => (!f.opis ? "Podaj opis zwierzęcia." : !f.gmina_id ? "Wybierz gminę." : null);
const blobUrl = (b) => (b && typeof b === "object" && b.size ? URL.createObjectURL(b) : null);
const withGminaName = (f) => ({ ...f, gmina_name: st().gminas.find((g) => g.id === f.gmina_id)?.name || f.gmina_name });

export async function createAnimal(fd) {
  if (!admin()) return deny;
  const f = readFields(fd); const bad = checkFields(f); if (bad) return { error: bad };
  const id = newId();
  const events = [];
  const waga = parseWeight(fd.get("waga_start"));
  if (waga) events.push({ id: newId(), animal_id: id, typ: "waga", data: f.data_przyjecia || todayISO(), opis: "Waga przy przyjęciu", waga, nastepny: null, reminded_at: null });
  const row = { id, ...withGminaName(f), zdjecie: blobUrl(fd.get("photo")), photo_path: null, created_at: new Date().toISOString(), events };
  set({ animals: [...st().animals, row] });
  return { ok: true, id };
}
export async function updateAnimal(fd) {
  if (!admin()) return deny;
  const id = (fd.get("id") || "").toString(); if (!id) return { error: "Brak identyfikatora wpisu." };
  const f = readFields(fd); const bad = checkFields(f); if (bad) return { error: bad };
  const up = blobUrl(fd.get("photo")); const rm = fd.get("removePhoto") === "1";
  set({ animals: st().animals.map((a) => (a.id !== id ? a : { ...a, ...withGminaName(f), ...(up ? { zdjecie: up } : rm ? { zdjecie: null } : {}) })) });
  return { ok: true };
}
export async function deleteAnimal(id) { if (!admin()) return deny; set({ animals: st().animals.filter((a) => a.id !== id) }); return { ok: true }; }
export async function wipeAllAnimals() { if (!admin()) return deny; set({ animals: [] }); return { ok: true }; }

function readEvent(e) {
  const typ = EVENT_TYPES[e?.typ] ? e.typ : null;
  const data = isDate(e?.data) ? e.data : null;
  const nastepny = isDate(e?.nastepny) ? e.nastepny : defaultNext(typ, data);
  return { typ, data, opis: (e?.opis || "").toString().trim() || null, waga: parseWeight(e?.waga), nastepny: EVENT_TYPES[typ]?.months ? nastepny : null };
}
const mapEvents = (fn) => set({ animals: st().animals.map((a) => ({ ...a, events: fn(a) })) });

export async function saveEvent(payload) {
  if (!admin()) return deny;
  let raw; try { raw = JSON.parse(payload); } catch { return { error: "Nieprawidłowe dane." }; }
  const ev = readEvent(raw);
  if (!ev.typ) return { error: "Wybierz rodzaj wpisu." };
  if (!ev.data) return { error: "Podaj datę." };
  if (ev.typ === "waga" && !ev.waga) return { error: "Podaj wagę w kg." };
  if (ev.typ === "zabieg" && !ev.opis) return { error: "Wpisz, jaki to był zabieg." };
  if (raw.id) mapEvents((a) => a.events.map((e) => (e.id === raw.id ? { ...e, ...ev, reminded_at: null } : e)));
  else {
    if (!raw.animal_id) return { error: "Brak zwierzęcia." };
    mapEvents((a) => (a.id === raw.animal_id ? [...a.events, { id: newId(), animal_id: a.id, ...ev, reminded_at: null, created_at: new Date().toISOString() }] : a.events));
  }
  return { ok: true };
}
export async function saveEventBulk(payload) {
  if (!admin()) return deny;
  let raw; try { raw = JSON.parse(payload); } catch { return { error: "Nieprawidłowe dane." }; }
  const ev = readEvent({ ...raw, waga: null, nastepny: null });
  const ids = Array.isArray(raw.animal_ids) ? raw.animal_ids.filter(Boolean) : [];
  if (!ev.typ || !ev.data) return { error: "Brak rodzaju lub daty." };
  if (!ids.length) return { error: "Zaznacz przynajmniej jedno zwierzę." };
  mapEvents((a) => (ids.includes(a.id) ? [...a.events, { id: newId(), animal_id: a.id, ...ev, reminded_at: null, created_at: new Date().toISOString() }] : a.events));
  return { ok: true, count: ids.length };
}
export async function deleteEvent(id) { if (!admin()) return deny; mapEvents((a) => a.events.filter((e) => e.id !== id)); return { ok: true }; }

export async function saveGminas(payload) {
  if (!admin()) return deny;
  let list; try { list = JSON.parse(payload); } catch { return { error: "Nieprawidłowe dane." }; }
  const keep = list.map((g) => ({ id: g.id, name: (g.name || "").trim(), code: (g.code || "").trim().toUpperCase() })).filter((g) => g.name && g.code);
  const used = new Set(st().animals.map((a) => a.gmina_id));
  const kept = new Set(keep.map((g) => g.id));
  const skipped = st().gminas.filter((g) => !kept.has(g.id) && used.has(g.id));
  const gminas = [...keep, ...skipped].sort((a, b) => a.name.localeCompare(b.name, "pl"));
  set({ gminas, animals: st().animals.map((a) => ({ ...a, gmina_name: gminas.find((g) => g.id === a.gmina_id)?.name || a.gmina_name })) });
  return skipped.length ? { ok: true, warning: "Niektórych gmin nie usunięto, bo mają przypisane zwierzęta." } : { ok: true };
}
export async function saveSettings(payload) {
  if (!admin()) return deny;
  let raw; try { raw = JSON.parse(payload); } catch { return { error: "Nieprawidłowe dane." }; }
  set({ settings: { ...st().settings, org_name: (raw.org_name || "").trim() || null, gmina_widzi_adoptujacych: !!raw.gmina_widzi_adoptujacych } });
  return { ok: true };
}
export async function acknowledgeExport() {
  if (!admin()) return deny;
  set({ settings: { ...st().settings, last_export_acknowledged_at: new Date().toISOString() } });
  return { ok: true };
}
