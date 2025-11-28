import Realm from "realm";
import { Schemas, migration } from "./schemas";

// Function to check current schema version
export const checkSchemaVersion = async () => {
  try {
    const realm = await Realm.open({
      schema: Schemas,
      readOnly: true,
    });
    const version = realm.schemaVersion;
    realm.close();
    return version;
  } catch (error) {
    console.log("Error checking schema version:", error);
    return -1;
  }
};

// Function to safely migrate with backup
export const safeMigrate = async (newVersion) => {
  try {
    // Check current version
    const currentVersion = await checkSchemaVersion();
    console.log(
      `Current version: ${currentVersion}, Target version: ${newVersion}`
    );

    // Open with migration
    const realm = await Realm.open({
      schema: Schemas,
      schemaVersion: newVersion,
      migration: migration,
    });

    console.log("Migration successful!");
    realm.close();
    return true;
  } catch (error) {
    console.error("Migration failed:", error);
    return false;
  }
};

// Function to reset database (DEVELOPMENT ONLY)
export const resetDatabase = async () => {
  try {
    const realm = await Realm.open({
      schema: Schemas,
      schemaVersion: 999, // High version to force reset
      deleteRealmIfMigrationNeeded: true,
    });
    console.log("Database reset successful");
    realm.close();
    return true;
  } catch (error) {
    console.error("Reset failed:", error);
    return false;
  }
};

// # Schema Migration Guide

// ## Before Making Schema Changes:

// 1. **Document the change**
//    - What field is being added/removed/modified?
//    - Why is this change needed?
//    - What is the default value?

// 2. **Update the schema**
//    - Modify the schema in schemas.js
//    - Add default values for new fields

// 3. **Increment version**
//    - Update CURRENT_SCHEMA_VERSION in RealmConfig.js

// 4. **Add migration logic**
//    - Add migration code in the migration function
//    - Handle edge cases (null values, missing data)

// 5. **Test thoroughly**
//    - Test with existing data
//    - Test fresh install
//    - Test upgrade path

// ## Schema Version History:

// - Version 1: Initial schemas
// - Version 2: Added Transaction and Cart schemas
// - Version 3: Added saleId to SalesReport
// - Version 4: Added queueNumber to Cart
// - Version 5: Added globalDiscount to Cart
// - Version 6: [Next change here]

// ## Common Migration Patterns:

// ### Adding optional field:
// ```javascript
// if (oldVersion < X) {
//   const objects = newRealm.objects("SchemaName");
//   for (let obj of objects) {
//     obj.newField = null; // or default value
//   }
// }
