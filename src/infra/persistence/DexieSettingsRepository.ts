import type { SettingsRepository } from "@app/ports";
import type { Settings } from "@domain/index";
import { BudgetingAppDatabase } from "./BudgetingAppDatabase";

export class DexieSettingsRepository implements SettingsRepository {
  constructor(private readonly db: BudgetingAppDatabase) {}

  async get(): Promise<Settings | undefined> {
    const rows = await this.db.settings.toArray();
    return rows[0];
  }

  async save(settings: Settings): Promise<void> {
    await this.db.transaction("rw", this.db.settings, async () => {
      await this.db.settings.clear();
      await this.db.settings.put(settings);
    });
  }
}

