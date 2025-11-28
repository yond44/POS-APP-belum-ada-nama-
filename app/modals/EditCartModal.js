import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRealm } from "@realm/react";
import Realm from "realm";

export default function EditCartModal({ visible, onClose, cart, onSuccess }) {
  const realm = useRealm();

  const [cartItems, setCartItems] = useState([]);
  const [globalDiscount, setGlobalDiscount] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [availableProducts, setAvailableProducts] = useState([]);
  const [showProductSelector, setShowProductSelector] = useState(false);

  useEffect(() => {
    if (visible) {
      // Load available products from realm
      const products = realm.objects("Product").filtered("stock > 0");
      setAvailableProducts(
        products.map((p) => ({
          _id: p._id,
          name: p.name,
          price: p.price,
          stock: p.stock,
          unit: p.unit || "pcs",
          category: p.category,
        }))
      );

      if (cart) {
        // Load cart items into local state
        const items = cart.items.map((item) => ({
          _id: item._id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
        }));
        setCartItems(items);
        setGlobalDiscount(cart.globalDiscount?.toString() || "");
        setCustomerName(cart.customerName || "");
        setTableNumber(cart.tableNumber || "");
      }
    }
  }, [cart, visible, realm]);

  const isProductInCart = (productId) => {
    return cartItems.some((item) =>
      item.productId?.equals
        ? item.productId.equals(productId)
        : item.productId === productId
    );
  };

  const addProductToCart = (product) => {
    // Check if product is already in cart
    if (isProductInCart(product._id)) {
      // Find the item and increase quantity
      const newItems = [...cartItems];
      const existingItem = newItems.find((item) =>
        item.productId?.equals
          ? item.productId.equals(product._id)
          : item.productId === product._id
      );
      if (existingItem) {
        existingItem.quantity += 1;
        setCartItems(newItems);
      }
    } else {
      // Add new item to cart
      const newItem = {
        _id: null, // Will be created when saving
        productId: product._id,
        productName: product.name,
        quantity: 1,
        unit: product.unit,
        unitPrice: product.price,
        discount: 0,
      };
      setCartItems([...cartItems, newItem]);
    }
  };

  const calculateItemTotal = (item) => {
    const subtotal = item.unitPrice * item.quantity;
    const discountAmount = (subtotal * (item.discount || 0)) / 100;
    return subtotal - discountAmount;
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => {
      return sum + item.unitPrice * item.quantity;
    }, 0);
  };

  const calculateTotalDiscount = () => {
    const itemDiscounts = cartItems.reduce((sum, item) => {
      const subtotal = item.unitPrice * item.quantity;
      return sum + (subtotal * (item.discount || 0)) / 100;
    }, 0);

    const subtotal = calculateSubtotal();
    const globalDiscountAmount =
      (subtotal * (parseFloat(globalDiscount) || 0)) / 100;

    return itemDiscounts + globalDiscountAmount;
  };

  const calculateGrandTotal = () => {
    const subtotal = calculateSubtotal();
    const totalDiscounts = calculateTotalDiscount();
    return subtotal - totalDiscounts;
  };

  const updateItemQuantity = (index, change) => {
    const newItems = [...cartItems];
    const newQuantity = newItems[index].quantity + change;

    if (newQuantity < 1) return;

    const product = realm.objectForPrimaryKey(
      "Product",
      newItems[index].productId
    );
    if (product && newQuantity > product.stock) {
      Alert.alert("Error", `Maximum stock available: ${product.stock}`);
      return;
    }

    newItems[index].quantity = newQuantity;
    setCartItems(newItems);
  };

  const updateItemDiscount = (index, change) => {
    const newItems = [...cartItems];
    const newDiscount = Math.max(
      0,
      Math.min(100, newItems[index].discount + change)
    );
    newItems[index].discount = newDiscount;
    setCartItems(newItems);
  };

  const removeItem = (index) => {
    if (cartItems.length === 1) {
      Alert.alert(
        "Error",
        "Cart must have at least one item. Delete the cart instead."
      );
      return;
    }

    Alert.alert("Remove Item", "Are you sure you want to remove this item?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          const newItems = cartItems.filter((_, i) => i !== index);
          setCartItems(newItems);
        },
      },
    ]);
  };

  const saveChanges = () => {
    if (cartItems.length === 0) {
      Alert.alert("Error", "Cart must have at least one item");
      return;
    }

    try {
      realm.write(() => {
        // Update cart details
        cart.customerName = customerName || undefined;
        cart.tableNumber = tableNumber || undefined;
        cart.globalDiscount = parseFloat(globalDiscount) || 0;
        cart.updatedAt = new Date();

        // Track which existing items to keep
        const itemsToDelete = [];

        // Update existing items
        cart.items.forEach((existingItem) => {
          const updatedItem = cartItems.find(
            (item) => item._id && item._id.equals(existingItem._id)
          );

          if (updatedItem) {
            // Update existing item
            existingItem.quantity = updatedItem.quantity;
            existingItem.discount = updatedItem.discount;
            existingItem.updatedAt = new Date();
          } else {
            // Mark for deletion
            itemsToDelete.push(existingItem);
          }
        });

        // Delete removed items
        itemsToDelete.forEach((item) => {
          const index = cart.items.indexOf(item);
          if (index > -1) {
            cart.items.splice(index, 1);
          }
          realm.delete(item);
        });

        // Add new items (items without _id)
        cartItems.forEach((item) => {
          if (!item._id) {
            const newCartItem = realm.create("CartItem", {
              _id: new Realm.BSON.ObjectId(),
              cartId: cart._id, // Add the cartId reference
              productId: item.productId,
              productName: item.productName,
              quantity: item.quantity,
              unit: item.unit,
              unitPrice: item.unitPrice,
              discount: item.discount || 0,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            cart.items.push(newCartItem);
          }
        });

        // Update cart totals
        cart.totalAmount = calculateGrandTotal();
      });

      Alert.alert("Success", "Cart updated successfully!");
      onClose();
      if (onSuccess) onSuccess();
    } catch (error) {
      Alert.alert("Error", "Failed to update cart: " + error.message);
    }
  };

  const ProductCard = ({ product }) => {
    const inCart = isProductInCart(product._id);

    return (
      <TouchableOpacity
        onPress={() => addProductToCart(product)}
        className={`p-4 rounded-2xl border mb-3 ${
          inCart ? "bg-blue-50 border-blue-300" : "bg-gray-50 border-gray-200"
        }`}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text
              className={`font-semibold text-base ${
                inCart ? "text-blue-900" : "text-gray-900"
              }`}
            >
              {product.name}
            </Text>
            <Text
              className={`text-sm mt-1 ${
                inCart ? "text-blue-700" : "text-gray-600"
              }`}
            >
              Rp {product.price.toLocaleString("id-ID")} / {product.unit}
            </Text>
            <Text
              className={`text-xs mt-1 ${
                inCart ? "text-blue-600" : "text-gray-500"
              }`}
            >
              Stock: {product.stock}
            </Text>
          </View>
          <View
            className={`w-10 h-10 rounded-full items-center justify-center ${
              inCart ? "bg-blue-500" : "bg-gray-300"
            }`}
          >
            <Ionicons
              name={inCart ? "checkmark" : "add"}
              size={20}
              color="#FFFFFF"
            />
          </View>
        </View>
        {inCart && (
          <View className="mt-2 pt-2 border-t border-blue-200">
            <Text className="text-blue-600 text-xs font-medium">
              In cart:{" "}
              {cartItems.find((item) =>
                item.productId?.equals
                  ? item.productId.equals(product._id)
                  : item.productId === product._id
              )?.quantity || 0}{" "}
              {product.unit}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Rest of the component remains the same...
  // [Include the rest of the JSX from the previous response]

  if (!visible) return null;

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-black/60" edges={["bottom"]}>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-white rounded-t-[32px] p-6 pb-10 shadow-2xl max-h-[90%]">
            <View className="w-12 h-1 bg-gray-300 rounded-full self-center mb-6" />

            {/* Header */}
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-2xl font-bold text-gray-900">
                  Edit Cart
                </Text>
                <Text className="text-sm text-gray-500 mt-1">
                  Queue #{cart?.queueNumber}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Customer Info */}
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  CUSTOMER INFO
                </Text>
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <TextInput
                      placeholder="Customer Name"
                      value={customerName}
                      onChangeText={setCustomerName}
                      className="bg-gray-50 rounded-2xl px-4 py-3 text-gray-900"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                  <View className="flex-1">
                    <TextInput
                      placeholder="Table Number"
                      value={tableNumber}
                      onChangeText={setTableNumber}
                      className="bg-gray-50 rounded-2xl px-4 py-3 text-gray-900"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                </View>
              </View>

              {/* Add Items Section */}
              <View className="mb-5">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-gray-700 text-xs font-semibold ml-1">
                    ADD ITEMS
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowProductSelector(!showProductSelector)}
                    className="bg-blue-50 px-3 py-1 rounded-full flex-row items-center"
                  >
                    <Ionicons
                      name={showProductSelector ? "chevron-up" : "chevron-down"}
                      size={16}
                      color="#3B82F6"
                    />
                    <Text className="text-blue-600 text-xs font-semibold ml-1">
                      {showProductSelector ? "Hide" : "Show"} Products
                    </Text>
                  </TouchableOpacity>
                </View>

                {showProductSelector && (
                  <View>
                    {availableProducts.map((product) => (
                      <ProductCard
                        key={product._id.toString()}
                        product={product}
                      />
                    ))}
                    {availableProducts.length === 0 && (
                      <View className="bg-gray-50 rounded-2xl p-6 items-center">
                        <Ionicons
                          name="cube-outline"
                          size={48}
                          color="#9CA3AF"
                        />
                        <Text className="text-gray-500 mt-2">
                          No products available
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>

              {/* Cart Items */}
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-3 ml-1">
                  CART ITEMS ({cartItems.length})
                </Text>

                <View className="bg-white rounded-2xl border border-gray-200">
                  {cartItems.map((item, index) => (
                    <View
                      key={index}
                      className={`p-4 ${
                        index < cartItems.length - 1
                          ? "border-b border-gray-100"
                          : ""
                      }`}
                    >
                      <View className="flex-row justify-between items-start mb-3">
                        <View className="flex-1">
                          <Text className="font-semibold text-gray-900 text-base">
                            {item.productName}
                          </Text>
                          <Text className="text-blue-600 font-bold text-lg mt-1">
                            Rp{" "}
                            {calculateItemTotal(item).toLocaleString("id-ID")}
                          </Text>
                        </View>
                        {cartItems.length > 1 && (
                          <TouchableOpacity
                            onPress={() => removeItem(index)}
                            className="w-8 h-8 bg-red-50 rounded-lg items-center justify-center"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={16}
                              color="#EF4444"
                            />
                          </TouchableOpacity>
                        )}
                      </View>

                      {/* Quantity Controls */}
                      <View className="flex-row items-center justify-between mb-2">
                        <Text className="text-gray-600 text-sm w-20">
                          Quantity:
                        </Text>
                        <View className="flex-row items-center bg-gray-50 rounded-xl">
                          <TouchableOpacity
                            onPress={() => updateItemQuantity(index, -1)}
                            className="w-8 h-8 items-center justify-center"
                          >
                            <Ionicons
                              name="remove-circle"
                              size={20}
                              color="#EF4444"
                            />
                          </TouchableOpacity>
                          <Text className="text-gray-900 font-semibold text-center min-w-[60px]">
                            {item.quantity} {item.unit}
                          </Text>
                          <TouchableOpacity
                            onPress={() => updateItemQuantity(index, 1)}
                            className="w-8 h-8 items-center justify-center"
                          >
                            <Ionicons
                              name="add-circle"
                              size={20}
                              color="#10B981"
                            />
                          </TouchableOpacity>
                        </View>
                        <Text className="text-gray-500 text-xs w-20 text-right">
                          × Rp {item.unitPrice.toLocaleString("id-ID")}
                        </Text>
                      </View>

                      {/* Discount Controls */}
                      <View className="flex-row items-center justify-between">
                        <Text className="text-gray-600 text-sm w-20">
                          Discount:
                        </Text>
                        <View className="flex-row items-center bg-gray-50 rounded-xl">
                          <TouchableOpacity
                            onPress={() => updateItemDiscount(index, -1)}
                            className="w-8 h-8 items-center justify-center"
                          >
                            <Ionicons
                              name="remove-circle"
                              size={20}
                              color="#EF4444"
                            />
                          </TouchableOpacity>
                          <Text className="text-gray-900 font-semibold text-center min-w-[60px]">
                            {item.discount}%
                          </Text>
                          <TouchableOpacity
                            onPress={() => updateItemDiscount(index, 1)}
                            className="w-8 h-8 items-center justify-center"
                          >
                            <Ionicons
                              name="add-circle"
                              size={20}
                              color="#10B981"
                            />
                          </TouchableOpacity>
                        </View>
                        {item.discount > 0 && (
                          <Text className="text-red-600 text-xs w-20 text-right">
                            -Rp{" "}
                            {(
                              (item.unitPrice * item.quantity * item.discount) /
                              100
                            ).toLocaleString("id-ID")}
                          </Text>
                        )}
                      </View>
                    </View>
                  ))}

                  {cartItems.length === 0 && (
                    <View className="p-6 items-center">
                      <Ionicons name="cart-outline" size={48} color="#9CA3AF" />
                      <Text className="text-gray-500 mt-2">
                        No items in cart
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Bill Summary */}
              {cartItems.length > 0 && (
                <View className="bg-gray-50 rounded-2xl p-4 mb-5 border border-gray-200">
                  <View className="flex-row items-center mb-4">
                    <Ionicons
                      name="receipt-outline"
                      size={20}
                      color="#6B7280"
                    />
                    <Text className="text-gray-900 font-bold text-base ml-2">
                      Bill Summary
                    </Text>
                  </View>

                  {/* Subtotal */}
                  <View>
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-gray-600">Subtotal</Text>
                      <Text className="text-gray-900 font-semibold">
                        Rp {calculateSubtotal().toLocaleString("id-ID")}
                      </Text>
                    </View>

                    {/* Item Discounts */}
                    {cartItems.some((item) => item.discount > 0) && (
                      <View className="flex-row justify-between mb-2">
                        <Text className="text-red-600">Item Discounts</Text>
                        <Text className="text-red-600 font-semibold">
                          - Rp{" "}
                          {cartItems
                            .reduce((sum, item) => {
                              const subtotal = item.unitPrice * item.quantity;
                              return (
                                sum + (subtotal * (item.discount || 0)) / 100
                              );
                            }, 0)
                            .toLocaleString("id-ID")}
                        </Text>
                      </View>
                    )}

                    {/* Global Discount */}
                    <View className="flex-row items-center gap-2 mb-2">
                      <Text className="text-gray-600">Global Discount</Text>
                      <View className="flex-1 flex-row items-center justify-end">
                        <TextInput
                          placeholder="0"
                          value={globalDiscount}
                          onChangeText={setGlobalDiscount}
                          keyboardType="decimal-pad"
                          className="bg-white px-2 py-1 rounded-lg text-gray-900 text-sm text-right w-16 border border-gray-200"
                          placeholderTextColor="#9CA3AF"
                        />
                        <Text className="text-gray-600 ml-1 mr-2">%</Text>
                        {globalDiscount && parseFloat(globalDiscount) > 0 && (
                          <Text className="text-red-600 font-semibold">
                            - Rp{" "}
                            {(
                              (calculateSubtotal() *
                                parseFloat(globalDiscount)) /
                              100
                            ).toLocaleString("id-ID")}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View className="flex-row justify-between">
                      <Text className="text-gray-600">Total Items</Text>
                      <Text className="text-gray-900 font-semibold">
                        {cartItems.reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )}{" "}
                        items
                      </Text>
                    </View>
                  </View>

                  {/* Grand Total */}
                  <View className="border-t border-gray-300 mt-4 pt-4">
                    <LinearGradient
                      colors={["#10B981", "#059669"]}
                      className="rounded-xl p-4"
                    >
                      <View className="flex-row justify-between items-center">
                        <View>
                          <Text className="text-white/80 text-xs">
                            GRAND TOTAL
                          </Text>
                          <Text className="text-white font-bold text-2xl mt-1">
                            Rp {calculateGrandTotal().toLocaleString("id-ID")}
                          </Text>
                        </View>
                        <View className="bg-white/20 rounded-xl px-3 py-2">
                          <Text className="text-white/80 text-xs">SAVINGS</Text>
                          <Text className="text-white font-bold">
                            Rp{" "}
                            {calculateTotalDiscount().toLocaleString("id-ID")}
                          </Text>
                        </View>
                      </View>
                    </LinearGradient>
                  </View>
                </View>
              )}

              {/* Action Buttons */}
              <View className="flex-row gap-3 mb-4">
                <TouchableOpacity
                  onPress={onClose}
                  className="flex-1 bg-gray-100 py-4 rounded-2xl"
                >
                  <Text className="text-gray-700 font-semibold text-center text-base">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={saveChanges}
                  disabled={cartItems.length === 0}
                  className="flex-1 py-4 rounded-2xl overflow-hidden"
                >
                  <LinearGradient
                    colors={
                      cartItems.length > 0
                        ? ["#3B82F6", "#2563EB"]
                        : ["#9CA3AF", "#6B7280"]
                    }
                    className="absolute inset-0"
                  />
                  <View className="flex-row items-center justify-center">
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#FFFFFF"
                    />
                    <Text className="text-white font-semibold text-center text-base ml-2">
                      Save Changes
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
