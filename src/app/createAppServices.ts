import { AppStateController } from "@app/state/AppState";
import { AppUseCases } from "@app/useCases/AppUseCases";
import { OpenExchangeRateProvider } from "@infra/network";
import { DexiePersistenceGateway, seedDefaultsIfNeeded } from "@infra/persistence";

export async function createAppServices() {
  const gateway = new DexiePersistenceGateway();
  await seedDefaultsIfNeeded(gateway);
  const useCases = new AppUseCases(gateway, new OpenExchangeRateProvider());
  const state = new AppStateController(useCases);
  await state.refresh();

  return {
    gateway,
    useCases,
    state
  };
}

