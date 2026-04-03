import type { Category } from "@domain/index";

export interface CategoryRepository {
  listAll(): Promise<Category[]>;
  getById(id: string): Promise<Category | undefined>;
  save(category: Category): Promise<void>;
  delete(id: string): Promise<void>;
}

