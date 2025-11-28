import React, { useState } from "react";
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
import { useRealm, useQuery } from "@realm/react";
import Realm from "realm";

export default function AddSalesModal({ visible, onClose, onSuccess }) {
  const realm = useRealm();
  const products = useQuery("Product");

  const [cartItems, setCartItems] = useState([]);
  const [qty, setQty] = useState("");
  const [discount, setDiscount] = useState("");
  const [selected, setSelected] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [globalDiscount, setGlobalDiscount] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [orderType, setOrderType] = useState("dineIn");

  const resetForm = () => {
    setSelected(null);
    setQty("");
    setDiscount("");
    setEditingIndex(null);
  };

  const handleClose = () => {
    setCartItems([]);
    resetForm();
    setGlobalDiscount("");
    setCustomerName("");
    setTableNumber("");
    setOrderType("dineIn");
    onClose();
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

  const addToCart = () => {
    if (!selected) return Alert.alert("Error", "Please choose a product");
    if (!qty) return Alert.alert("Error", "Please enter quantity");

    const quantity = parseFloat(qty);
    const discountPercent = parseFloat(discount) || 0;

    if (quantity > selected.stock) {
      return Alert.alert(
        "Error",
        `Insufficient stock. Available: ${selected.stock} ${selected.unit || "pcs"}`
      );
    }

    const cartItem = {
      productId: selected._id,
      productName: selected.name,
      quantity: quantity,
      unit: selected.unit || "pcs",
      unitPrice: selected.price,
      discount: discountPercent,
      availableStock: selected.stock,
    };

    if (editingIndex !== null) {
      const updatedCart = [...cartItems];
      updatedCart[editingIndex] = cartItem;
      setCartItems(updatedCart);
      setEditingIndex(null);
    } else {
      const existingIndex = cartItems.findIndex(
        (item) => item.productId === selected._id
      );

      if (existingIndex !== -1) {
        Alert.alert(
          "Product Already in Cart",
          "Do you want to update the quantity?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Update",
              onPress: () => {
                const updatedCart = [...cartItems];
                updatedCart[existingIndex].quantity += quantity;
                setCartItems(updatedCart);
              },
            },
          ]
        );
      } else {
        setCartItems([...cartItems, cartItem]);
      }
    }

    resetForm();
  };

  const editCartItem = (index) => {
    const item = cartItems[index];
    const product = products.find((p) => p._id === item.productId);
    setSelected(product);
    setQty(item.quantity.toString());
    setDiscount(item.discount.toString());
    setEditingIndex(index);
  };

  const removeFromCart = (index) => {
    Alert.alert("Remove Item", "Are you sure you want to remove this item?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        onPress: () => {
          const updatedCart = cartItems.filter((_, i) => i !== index);
          setCartItems(updatedCart);
        },
        style: "destructive",
      },
    ]);
  };

  const saveToCart = () => {
    if (cartItems.length === 0) {
      return Alert.alert("Error", "Please add at least one item");
    }

    try {
      realm.write(() => {
        // Get the latest queue number for today
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todaysCarts = realm
          .objects("Cart")
          .filtered("createdAt >= $0", today)
          .sorted("queueNumber", true);

        const nextQueueNumber =
          todaysCarts.length > 0 ? (todaysCarts[0].queueNumber || 0) + 1 : 1;

        // Create the main cart with the queue number
        const cartId = new Realm.BSON.ObjectId();
        const cart = realm.create("Cart", {
          _id: cartId,
          customerName: customerName || undefined,
          tableNumber: tableNumber || undefined,
          queueNumber: nextQueueNumber, // This resets to 1 each day
          orderType: orderType,
          status: "active",
          globalDiscount: parseFloat(globalDiscount) || 0,
          notes: undefined,
          paymentMethod: undefined,
          items: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Create cart items and add them to the cart
        cartItems.forEach((item) => {
          const cartItem = realm.create("CartItem", {
            _id: new Realm.BSON.ObjectId(),
            cartId: cartId,
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            discount: item.discount || 0,
            createdAt: new Date(),
          });

          cart.items.push(cartItem);
        });
      });

      Alert.alert("Success", "Items added to cart successfully!");
      handleClose();
      if (onSuccess) onSuccess();
    } catch (error) {
      Alert.alert("Error", "Failed to add to cart: " + error.message);
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={handleClose}
    >
      <SafeAreaView className="flex-1 bg-black/60" edges={["bottom"]}>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-white rounded-t-[32px] p-6 pb-10 shadow-2xl max-h-[90%]">
            <View className="w-12 h-1 bg-gray-300 rounded-full self-center mb-6" />

            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-2xl font-bold text-gray-900">
                  New Sale
                </Text>
                <Text className="text-sm text-gray-500 mt-1">
                  Add multiple products to cart
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                {cartItems.length > 0 && (
                  <View className="bg-blue-100 px-3 py-1 rounded-full">
                    <Text className="text-blue-600 font-bold text-sm">
                      {cartItems.length} items
                    </Text>
                  </View>
                )}
                <TouchableOpacity
                  onPress={handleClose}
                  className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
                >
                  <Ionicons name="close" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Customer Info Section */}
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  CUSTOMER INFO (OPTIONAL)
                </Text>
                <View className="flex-row gap-3 mb-3">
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

                {/* Order Type Selection */}
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => setOrderType("dineIn")}
                    className={`flex-1 py-3 rounded-xl border ${
                      orderType === "dineIn"
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <Text
                      className={`text-center font-semibold ${
                        orderType === "dineIn"
                          ? "text-blue-600"
                          : "text-gray-600"
                      }`}
                    >
                      Dine In
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setOrderType("takeAway")}
                    className={`flex-1 py-3 rounded-xl border ${
                      orderType === "takeAway"
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <Text
                      className={`text-center font-semibold ${
                        orderType === "takeAway"
                          ? "text-blue-600"
                          : "text-gray-600"
                      }`}
                    >
                      Take Away
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Product Selection */}
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  SELECT PRODUCT
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {products.map((item) => (
                    <TouchableOpacity
                      key={item._id.toString()}
                      onPress={() => setSelected(item)}
                      className={`mr-3 p-4 rounded-2xl border-2 min-w-[140px] ${
                        selected?._id === item._id
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <View className="flex-row items-center justify-between mb-2">
                        <View className="w-8 h-8 bg-blue-100 rounded-lg items-center justify-center">
                          <Ionicons name="cube" size={16} color="#3B82F6" />
                        </View>
                        {selected?._id === item._id && (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color="#3B82F6"
                          />
                        )}
                      </View>
                      <Text className="font-semibold text-gray-900 text-sm mb-1">
                        {item.name}
                      </Text>
                      <Text className="text-blue-600 font-bold text-sm">
                        Rp {item.price.toLocaleString("id-ID")}
                      </Text>
                      <View className="flex-row items-center mt-2">
                        <View
                          className={`w-2 h-2 rounded-full mr-1 ${
                            item.stock > 0 ? "bg-green-500" : "bg-red-500"
                          }`}
                        />
                        <Text
                          className={`text-xs ${
                            item.stock > 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {item.stock} {item.unit || "pcs"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Input Fields */}
              {selected && (
                <>
                  <View className="flex-row gap-3 mb-4">
                    <View className="flex-1">
                      <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                        QUANTITY
                      </Text>
                      <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                        <Ionicons
                          name="layers-outline"
                          size={20}
                          color="#9CA3AF"
                        />
                        <TextInput
                          placeholder="0"
                          value={qty}
                          onChangeText={setQty}
                          keyboardType="decimal-pad"
                          className="flex-1 ml-3 text-gray-900 text-base"
                          placeholderTextColor="#9CA3AF"
                        />
                        <Text className="text-gray-500 text-sm">
                          {selected.unit || "pcs"}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-1">
                      <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                        DISCOUNT (%)
                      </Text>
                      <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                        <Ionicons
                          name="pricetag-outline"
                          size={20}
                          color="#9CA3AF"
                        />
                        <TextInput
                          placeholder="0"
                          value={discount}
                          onChangeText={setDiscount}
                          keyboardType="decimal-pad"
                          className="flex-1 ml-3 text-gray-900 text-base"
                          placeholderTextColor="#9CA3AF"
                        />
                        <Text className="text-gray-500 text-sm">%</Text>
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={addToCart}
                    className="bg-blue-600 py-3 rounded-xl mb-5"
                  >
                    <Text className="text-white font-semibold text-center">
                      {editingIndex !== null ? "Update Item" : "Add to Cart"}
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {/* Cart Items */}
              {cartItems.length > 0 && (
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
                          <TouchableOpacity
                            onPress={() => removeFromCart(index)}
                            className="w-8 h-8 bg-red-50 rounded-lg items-center justify-center"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={16}
                              color="#EF4444"
                            />
                          </TouchableOpacity>
                        </View>

                        {/* Quantity Controls */}
                        <View className="flex-row items-center justify-between mb-2">
                          <Text className="text-gray-600 text-sm w-20">
                            Quantity:
                          </Text>
                          <View className="flex-row items-center bg-gray-50 rounded-xl">
                            <TouchableOpacity
                              onPress={() => {
                                const updatedCart = [...cartItems];
                                if (updatedCart[index].quantity > 1) {
                                  updatedCart[index].quantity -= 1;
                                  setCartItems(updatedCart);
                                }
                              }}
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
                              onPress={() => {
                                const updatedCart = [...cartItems];
                                if (
                                  updatedCart[index].quantity <
                                  item.availableStock
                                ) {
                                  updatedCart[index].quantity += 1;
                                  setCartItems(updatedCart);
                                } else {
                                  Alert.alert(
                                    "Error",
                                    `Maximum stock available: ${item.availableStock}`
                                  );
                                }
                              }}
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
                              onPress={() => {
                                const updatedCart = [...cartItems];
                                if (updatedCart[index].discount > 0) {
                                  updatedCart[index].discount = Math.max(
                                    0,
                                    updatedCart[index].discount - 1
                                  );
                                  setCartItems(updatedCart);
                                }
                              }}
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
                              onPress={() => {
                                const updatedCart = [...cartItems];
                                if (updatedCart[index].discount < 100) {
                                  updatedCart[index].discount = Math.min(
                                    100,
                                    updatedCart[index].discount + 1
                                  );
                                  setCartItems(updatedCart);
                                }
                              }}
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
                                (item.unitPrice *
                                  item.quantity *
                                  item.discount) /
                                100
                              ).toLocaleString("id-ID")}
                            </Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              )}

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

                  {/* Items List */}
                  <View className="space-y-2 mb-3">
                    {cartItems.map((item, index) => (
                      <View key={index} className="pb-2">
                        <View className="flex-row justify-between">
                          <Text className="text-gray-700 font-medium flex-1">
                            {item.productName}
                          </Text>
                        </View>
                        <View className="flex-row justify-between mt-1">
                          <Text className="text-gray-500 text-xs">
                            {item.quantity} {item.unit} × Rp{" "}
                            {item.unitPrice.toLocaleString("id-ID")}
                            {item.discount > 0 && ` (-${item.discount}%)`}
                          </Text>
                          <Text className="text-gray-700 text-sm font-medium">
                            Rp{" "}
                            {calculateItemTotal(item).toLocaleString("id-ID")}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  {/* Divider */}
                  <View className="border-t border-gray-300 my-3" />

                  {/* Subtotal */}
                  <View className="space-y-2">
                    <View className="flex-row justify-between">
                      <Text className="text-gray-600">Subtotal</Text>
                      <Text className="text-gray-900 font-semibold">
                        Rp {calculateSubtotal().toLocaleString("id-ID")}
                      </Text>
                    </View>

                    {/* Item Discounts */}
                    {cartItems.some((item) => item.discount > 0) && (
                      <View className="flex-row justify-between">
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
                    <View className="flex-row items-center gap-2">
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
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={handleClose}
                  className="flex-1 bg-gray-100 py-4 rounded-2xl"
                >
                  <Text className="text-gray-700 font-semibold text-center text-base">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={saveToCart}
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
                    <Ionicons name="cart" size={20} color="#FFFFFF" />
                    <Text className="text-white font-semibold text-center text-base ml-2">
                      Save to Cart{" "}
                      {cartItems.length > 0 && `(${cartItems.length})`}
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
