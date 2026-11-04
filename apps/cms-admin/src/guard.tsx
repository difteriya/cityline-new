import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { useBlocker } from "react-router-dom";
import { Confirm } from "./components";
const Context = createContext<(id: string, dirty: boolean) => void>(() => {});
export function useUnsaved(dirty: boolean) {
  const register = useContext(Context),
    id = useId();
  useEffect(() => {
    register(id, dirty);
    return () => register(id, false);
  }, [dirty, id, register]);
  return useCallback(() => register(id, false), [id, register]);
}
export function GuardProvider({ children }: { children: ReactNode }) {
  const ids = useRef(new Set<string>());
  const [dirty, setDirty] = useState(false);
  const register = useCallback((id: string, value: boolean) => {
    if (value) ids.current.add(id);
    else ids.current.delete(id);
    setDirty(ids.current.size > 0);
  }, []);
  const blocker = useBlocker(useCallback(() => ids.current.size > 0, []));
  useEffect(() => {
    if (!dirty) return;
    const stop = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [dirty]);
  return (
    <Context.Provider value={register}>
      {children}
      {blocker.state === "blocked" ? (
        <Confirm
          title="Dəyişikliklər saxlanılmayıb"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        >
          Səhifədən çıxsanız, saxlanılmamış dəyişikliklər itəcək.
        </Confirm>
      ) : null}
    </Context.Provider>
  );
}
