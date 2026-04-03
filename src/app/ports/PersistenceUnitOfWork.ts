export interface PersistenceUnitOfWork {
  runInTransaction<T>(work: () => Promise<T>): Promise<T>;
}

