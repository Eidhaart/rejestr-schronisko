import { createRoot } from "react-dom/client";
import { useEffect, useState, useSyncExternalStore } from "react";
import AppShell from "../components/AppShell.jsx";
import Login from "../components/Login.jsx";
import PrintPage from "../app/druk/page.js";
import CardPrint from "../app/druk/wpis/page.js";
import { store, subscribe, set, seed, animalsFor, orgName, seesAdopters } from "./store";
import { login } from "./mock-actions";
import { toast } from "./toast";

// the sandbox has no dialogs; in the demo "Usunąć?" just means yes
window.confirm = () => true;

const useVersion = () => useSyncExternalStore(subscribe, () => store.version);

function Root() {
  useVersion();
  const s = store.state;
  if (s.print) return <Print />;
  if (!s.session) return <><Login orgName={orgName(s.settings)} /><DemoBar /></>;

  // the same props app/page.js builds on the server
  const session = s.session;
  const isAdmin = session.role === "admin";
  const gminas = isAdmin
    ? s.gminas
    : s.gminas.filter((g) => g.id === session.gminaId).map(({ code, ...g }) => g);
  const sent = s.settings.last_export_sent_at ? new Date(s.settings.last_export_sent_at).getTime() : 0;
  const ack = s.settings.last_export_acknowledged_at ? new Date(s.settings.last_export_acknowledged_at).getTime() : 0;
  return (
    <>
      <AppShell
        key={session.role + (session.gminaId || "")}
        session={session}
        orgName={orgName(s.settings)}
        initialAnimals={animalsFor(session)}
        gminas={gminas}
        canSeeAdopters={seesAdopters(session, s.settings)}
        settings={isAdmin ? { org_name: s.settings.org_name || "", gmina_widzi_adoptujacych: !!s.settings.gmina_widzi_adoptujacych } : null}
        exportPending={isAdmin && sent > ack}
        lastExportSentAt={isAdmin ? s.settings.last_export_sent_at : null}
      />
      <DemoBar />
    </>
  );
}

function Print() {
  const v = useVersion();
  const [el, setEl] = useState(null);
  useEffect(() => {
    let live = true;
    const p = store.state.print;
    const Page = p.path === "/druk/wpis" ? CardPrint : PrintPage;
    Promise.resolve(Page({ searchParams: p.params })).then((x) => live && setEl(x));
    window.scrollTo(0, 0);
    return () => { live = false; };
  }, [v]);
  return <div style={{ background: "#fff", minHeight: "100vh", color: "#1c1917" }}>{el}</div>;
}

function DemoBar() {
  const s = store.state;
  const go = async (code) => { await login(code); };
  return (
    <div className={"fixed z-40 left-3 rounded-2xl bg-stone-900/95 text-stone-100 shadow-lg " + (s.session ? "bottom-20 px-3 py-2 text-xs" : "bottom-3 right-3 sm:right-auto sm:max-w-md px-4 py-3 text-sm")}>
      {!s.session ? (
        <>
          <p><strong>Wersja demo</strong> z przykładowymi danymi. Wejdź jako:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => go("ADMIN")} className="rounded-lg bg-teal-600 hover:bg-teal-500 px-3 py-2 font-medium">Schronisko</button>
            {s.gminas.map((g) => (
              <button key={g.id} onClick={() => go(g.code)} className="rounded-lg bg-stone-700 hover:bg-stone-600 px-3 py-2">Gmina {g.name}</button>
            ))}
          </div>
          <p className="mt-2 text-stone-400 text-xs">Albo wpisz kod: ADMIN, {s.gminas.map((g) => g.code).join(", ")}</p>
        </>
      ) : (
        <div className="flex items-center gap-3 flex-wrap">
          <span><strong>Demo</strong> · {s.session.role === "admin" ? <>widok schroniska · nowy pies: zielony <strong>+</strong> w prawym dolnym rogu</> : "widok gminy " + s.session.gminaName + " (tylko podgląd)"}</span>
          <button onClick={() => { set({ ...seed(), session: s.session }); toast("Przywrócono przykładowe dane."); }} className="rounded-lg bg-stone-700 hover:bg-stone-600 px-3 py-1.5">Przywróć dane</button>
        </div>
      )}
    </div>
  );
}

// print links and downloads: in the real app these open a new tab or a file
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a) return;
  const href = a.getAttribute("href") || "";
  if (href.startsWith("/druk")) {
    e.preventDefault();
    const u = new URL(href, "http://x");
    set({ print: { path: u.pathname, params: Object.fromEntries(u.searchParams) } });
  } else if (href.startsWith("/api/export")) {
    e.preventDefault();
    toast("W prawdziwej aplikacji pobiera się tu plik " + (href.includes("xlsx") ? "Excel." : "CSV."));
  }
}, true);

function start(data) {
  if (data?.state?.animals) store.state = { ...data.state, print: null };
  window.__snap = () => window.claude?.hot?.snapshot?.(() => ({ state: store.state }));
  createRoot(document.getElementById("root")).render(<Root />);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
