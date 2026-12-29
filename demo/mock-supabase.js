import { store } from "./store";
// only what the print page asks for: the gmina's name
export function getServiceClient() {
  return { from: () => ({ select: () => ({ eq: (_c, id) => ({ single: async () => ({ data: store.state.gminas.find((g) => g.id === id) || null }) }) }) }) };
}
