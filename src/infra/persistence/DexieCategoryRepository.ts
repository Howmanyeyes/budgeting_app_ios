import type { CategoryRepository } from "@app/ports";
import type { Category } from "@domain/index";
import { BudgetingAppDatabase } from "./BudgetingAppDatabase";

export class DexieCategoryRepository implements CategoryRepository {
  constructor(private readonly db: BudgetingAppDatabase) {}

  async listAll(): Promise<Category[]> {
    return this.db.categories.toArray();
  }

  async getById(id: string): Promise<Category | undefined> {
    return this.db.categories.get(id);
  }

  async save(category: Category): Promise<void> {
    await this.db.categories.put(category);
  }

  async delete(id: string): Promise<void> {
    await this.db.categories.delete(id);
  }
}

