import { store, animalsFor, orgName, seesAdopters } from "./store";
export { orgName, seesAdopters };
export async function loadSettings() { return store.state.settings; }
export async function loadAnimals(session, opts = {}) { return animalsFor(session, opts); }
