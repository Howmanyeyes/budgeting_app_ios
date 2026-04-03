import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createAppServices, type AppReadModel, type AppUseCases } from "@app/index";
import type { PersistenceGateway } from "@infra/persistence";

interface AppContextValue {
  loading: boolean;
  error?: string;
  model: AppReadModel;
  useCases?: AppUseCases;
  gateway?: PersistenceGateway;
  refresh: () => Promise<void>;
}

const EMPTY_MODEL: AppReadModel = {
  accounts: [],
  categories: [],
  transactions: [],
  exchangeRates: []
};

const AppContext = createContext<AppContextValue>({
  loading: true,
  model: EMPTY_MODEL,
  refresh: async () => {}
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [model, setModel] = useState<AppReadModel>(EMPTY_MODEL);
  const [useCases, setUseCases] = useState<AppUseCases>();
  const [gateway, setGateway] = useState<PersistenceGateway>();

  useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      setLoading(true);
      setError(undefined);
      try {
        const services = await createAppServices();
        if (!isMounted) {
          return;
        }
        setGateway(services.gateway);
        setUseCases(services.useCases);
        setModel(services.state.getSnapshot());
      } catch (loadError) {
        if (!isMounted) {
          return;
        }
        setError(loadError instanceof Error ? loadError.message : "Failed to initialize app services.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      loading,
      error,
      model,
      useCases,
      gateway,
      refresh: async () => {
        if (!useCases) {
          return;
        }
        const next = await useCases.loadReadModel();
        setModel(next);
      }
    }),
    [loading, error, model, useCases, gateway]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  return useContext(AppContext);
}

