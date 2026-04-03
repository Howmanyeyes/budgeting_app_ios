export type CategoryKind = "expense" | "income" | "universal";

export interface Category {
  id: string;
  name: string;
  icon: string;
  kind: CategoryKind;
  createdAt: string;
  updatedAt: string;
}

