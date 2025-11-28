import { Schemas, migration } from "./schemas";

// Current schema version - INCREMENT THIS when you change schemas
export const CURRENT_SCHEMA_VERSION = 5;

// Realm configuration
export const realmConfig = {
  schema: Schemas,
  schemaVersion: CURRENT_SCHEMA_VERSION,
  migration: migration,
  // Only use this in development when you want to reset
  // deleteRealmIfMigrationNeeded: false,
};

// Development config (with reset option)
export const devRealmConfig = {
  ...realmConfig,
  deleteRealmIfMigrationNeeded: __DEV__, // Only in development mode
};
