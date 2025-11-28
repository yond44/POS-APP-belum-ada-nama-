import { BSON } from "realm";

export const UserSchema = {
  name: "User",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    name: "string",
    email: "string",
    password: "string",
    createdAt: { type: "date", default: new Date() },
  },
};

export const ProductSchema = {
  name: "Product",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    name: "string",
    price: "double",
    stock: { type: "int", default: 0 },
    unit: { type: "string", default: "pcs" },
    createdAt: { type: "date", default: new Date() },
    updatedAt: { type: "date", default: new Date() },
  },
};

export const SalesReportSchema = {
  name: "SalesReport",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    saleId: { type: "objectId", optional: true }, // Links items to same sale
    date: "date",
    productId: "objectId",
    productName: "string",
    quantity: "double",
    unit: "string",
    unitPrice: "double",
    discount: { type: "double", default: 0 },
    subtotal: "double",
    total: "double",
    globalDiscount: { type: "double", default: 0 },
    createdAt: { type: "date", default: new Date() },
  },
};

// Cart Item Schema - simplified
export const CartItemSchema = {
  name: "CartItem",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    cartId: "objectId",
    productId: "objectId",
    productName: "string",
    quantity: "double",
    unit: "string",
    unitPrice: "double",
    discount: { type: "double", default: 0 },
    createdAt: { type: "date", default: new Date() },
  },
};

export const CartSchema = {
  name: "Cart",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    customerName: { type: "string", optional: true },
    tableNumber: { type: "string", optional: true },
    queueNumber: { type: "double", optional: true },
    orderType: { type: "string", default: "dineIn" },
    status: { type: "string", default: "active" },
    items: { type: "list", objectType: "CartItem", default: [] },
    globalDiscount: { type: "double", default: 0 }, // NEW FIELD
    paymentMethod: { type: "string", optional: true },
    notes: { type: "string", optional: true },
    createdAt: { type: "date", default: new Date() },
    updatedAt: { type: "date", default: new Date() },
  },
};

// New Transaction Schema for completed transactions
export const TransactionSchema = {
  name: "Transaction",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    transactionNumber: { type: "string", indexed: true }, // e.g., "TRX-2024-0001"
    customerName: { type: "string", optional: true },
    tableNumber: { type: "string", optional: true },
    orderType: { type: "string", default: "dineIn" }, // dineIn, takeout
    items: "string", // JSON string of items for historical record
    itemCount: { type: "int", default: 0 },
    subtotal: "double",
    itemDiscounts: { type: "double", default: 0 },
    globalDiscount: { type: "double", default: 0 },
    totalDiscount: { type: "double", default: 0 },
    grandTotal: "double",
    paymentMethod: { type: "string", default: "cash" },
    paymentStatus: { type: "string", default: "paid" }, // paid, pending, partial
    amountPaid: { type: "double", default: 0 },
    change: { type: "double", default: 0 },
    notes: { type: "string", optional: true },
    servedBy: { type: "string", optional: true }, // User/staff who processed
    date: "date",
    createdAt: { type: "date", default: new Date() },
  },
};

export const AccountingSchema = {
  name: "Accounting",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    type: "string", // income, expense
    category: { type: "string", default: "general" },
    amount: "double",
    description: { type: "string", optional: true },
    date: "date",
    createdAt: { type: "date", default: new Date() },
  },
};

export const SaleSchema = {
  name: "Sale",
  primaryKey: "_id",
  properties: {
    _id: "objectId",
    productId: "objectId",
    productName: "string",
    quantity: "double",
    unit: "string",
    price: "double",
    total: "double",
    createdAt: { type: "date", default: new Date() },
  },
};

export const Schemas = [
  UserSchema,
  ProductSchema,
  SalesReportSchema,
  CartItemSchema,
  CartSchema,
  TransactionSchema,
  AccountingSchema,
  SaleSchema,
];

// Migration function for schema updates
export const migration = (oldRealm, newRealm) => {
  const oldVersion = oldRealm.schemaVersion;
  console.log(
    `Migrating from version ${oldVersion} to ${newRealm.schemaVersion}`
  );

  // Handle each version upgrade
  if (oldVersion < 2) {
    // Initial schemas added
    console.log("Migrating to version 2: Adding initial schemas");
  }

  if (oldVersion < 3) {
    // Added saleId to SalesReport
    console.log("Migrating to version 3: Adding saleId to SalesReport");
    try {
      const newSalesReports = newRealm.objects("SalesReport");
      for (let i = 0; i < newSalesReports.length; i++) {
        if (!newSalesReports[i].saleId) {
          newSalesReports[i].saleId = new BSON.ObjectId();
        }
      }
    } catch (e) {
      console.log("No SalesReport to migrate");
    }
  }

  if (oldVersion < 4) {
    // Added queueNumber to Cart
    console.log("Migrating to version 4: Adding queueNumber to Cart");
    try {
      const newCarts = newRealm.objects("Cart");
      for (let i = 0; i < newCarts.length; i++) {
        if (newCarts[i].queueNumber === undefined) {
          newCarts[i].queueNumber = null;
        }
      }
    } catch (e) {
      console.log("No Cart to migrate");
    }
  }

  if (oldVersion < 5) {
    // Added globalDiscount to Cart
    console.log("Migrating to version 5: Adding globalDiscount to Cart");
    try {
      const newCarts = newRealm.objects("Cart");
      for (let i = 0; i < newCarts.length; i++) {
        if (newCarts[i].globalDiscount === undefined) {
          newCarts[i].globalDiscount = 0;
        }
      }
    } catch (e) {
      console.log("No Cart to migrate for globalDiscount");
    }
  }

  // Future migrations can be added here
  // if (oldVersion < 4) { ... }
};

// Helper function to generate transaction numbers
export const generateTransactionNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const timestamp = Date.now().toString().slice(-4);
  return `TRX-${year}${month}${day}-${timestamp}`;
};
