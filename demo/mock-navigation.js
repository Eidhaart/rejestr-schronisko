import { emit } from "./store";
export function useRouter() { return { refresh: () => emit(), push: () => {}, replace: () => {} }; }
