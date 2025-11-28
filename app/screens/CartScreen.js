import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRealm, useQuery } from "@realm/react";
import Realm from "realm";
import EditCartModal from "../modals/EditCartModal";

export default function CartScreen({ navigation }) {
  const realm = useRealm();
  const carts = useQuery("Cart")
    .filtered("status == 'active'")
    .sorted("createdAt", true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedCart, setExpandedCart] = useState(null);
  const [editingCart, setEditingCart] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const calculateItemTotal = (item) => {
    const subtotal = item.unitPrice * item.quantity;
    const discountAmount = (subtotal * (item.discount || 0)) / 100;
    return subtotal - discountAmount;
  };

  const calculateCartSubtotal = (cart) => {
    return cart.items.reduce((sum, item) => {
      return sum + item.unitPrice * item.quantity;
    }, 0);
  };

  const calculateCartTotalDiscount = (cart) => {
    const itemDiscounts = cart.items.reduce((sum, item) => {
      const subtotal = item.unitPrice * item.quantity;
      return sum + (subtotal * (item.discount || 0)) / 100;
    }, 0);

    const subtotal = calculateCartSubtotal(cart);
    const globalDiscountAmount = (subtotal * (cart.globalDiscount || 0)) / 100;

    return itemDiscounts + globalDiscountAmount;
  };

  const calculateCartGrandTotal = (cart) => {
    const subtotal = calculateCartSubtotal(cart);
    const totalDiscounts = calculateCartTotalDiscount(cart);
    return subtotal - totalDiscounts;
  };

  const generateTransactionNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysTransactions = realm
      .objects("Transaction")
      .filtered("createdAt >= $0", today)
      .sorted("createdAt", true);

    const nextNumber = String(todaysTransactions.length + 1).padStart(4, "0");
    return `TRX-${year}${month}${day}-${nextNumber}`;
  };

  const handleCheckout = (cart) => {
    Alert.alert(
      "Complete Transaction",
      `Complete transaction${cart.customerName ? ` for ${cart.customerName}` : ""}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Complete",
          onPress: () => processCheckout(cart),
        },
      ]
    );
  };

  const processCheckout = (cart) => {
    try {
      realm.write(() => {
        const grandTotal = calculateCartGrandTotal(cart);
        const subtotal = calculateCartSubtotal(cart);
        const itemDiscounts = cart.items.reduce((sum, item) => {
          const itemSubtotal = item.unitPrice * item.quantity;
          return sum + (itemSubtotal * (item.discount || 0)) / 100;
        }, 0);

        // Create transaction record
        realm.create("Transaction", {
          _id: new Realm.BSON.ObjectId(),
          transactionNumber: generateTransactionNumber(),
          customerName: cart.customerName || undefined,
          tableNumber: cart.tableNumber || undefined,
          orderType: cart.orderType || "dineIn",
          items: JSON.stringify(
            cart.items.map((item) => ({
              productId: item.productId.toString(),
              productName: item.productName,
              quantity: item.quantity,
              unit: item.unit,
              unitPrice: item.unitPrice,
              discount: item.discount,
              total: calculateItemTotal(item),
            }))
          ),
          itemCount: cart.items.length,
          subtotal: subtotal,
          itemDiscounts: itemDiscounts,
          globalDiscount: cart.globalDiscount || 0,
          totalDiscount: calculateCartTotalDiscount(cart),
          grandTotal: grandTotal,
          paymentMethod: cart.paymentMethod || "cash",
          paymentStatus: "paid",
          amountPaid: grandTotal,
          change: 0,
          notes: cart.notes || undefined,
          servedBy: undefined,
          date: new Date(),
          createdAt: new Date(),
        });

        // Create sales report entries
        const saleId = new Realm.BSON.ObjectId();
        cart.items.forEach((item) => {
          realm.create("SalesReport", {
            _id: new Realm.BSON.ObjectId(),
            saleId: saleId,
            date: new Date(),
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            discount: item.discount,
            subtotal: item.unitPrice * item.quantity,
            total: calculateItemTotal(item),
            globalDiscount: cart.globalDiscount || 0,
            createdAt: new Date(),
          });

          // Update product stock
          const product = realm.objectForPrimaryKey("Product", item.productId);
          if (product) {
            product.stock -= item.quantity;
            product.updatedAt = new Date();
          }
        });

        // Delete cart items and cart
        cart.items.forEach((item) => {
          realm.delete(item);
        });
        realm.delete(cart);
      });

      Alert.alert("Success", "Transaction completed successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to complete transaction: " + error.message);
    }
  };

  const handleCancelCart = (cart) => {
    Alert.alert(
      "Cancel Cart",
      `Are you sure you want to cancel this cart${cart.customerName ? ` for ${cart.customerName}` : ""}?\n\nThis action cannot be undone.`,
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: () => {
            try {
              realm.write(() => {
                // Delete all cart items first
                cart.items.forEach((item) => {
                  realm.delete(item);
                });
                // Then delete the cart itself
                realm.delete(cart);
              });
              Alert.alert("Success", "Cart cancelled successfully!");
            } catch (error) {
              Alert.alert("Error", "Failed to cancel cart: " + error.message);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white px-6 py-4 border-b border-gray-200">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={20} color="#374151" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-gray-900">Shopping Cart</Text>
          <View className="w-10" />
        </View>
      </View>

      {/* Cart List */}
      <ScrollView
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {carts.length === 0 ? (
          <View className="flex-1 items-center justify-center py-20">
            <View className="w-24 h-24 bg-gray-100 rounded-full items-center justify-center mb-4">
              <Ionicons name="cart-outline" size={48} color="#9CA3AF" />
            </View>
            <Text className="text-gray-900 font-semibold text-lg mb-2">
              No active carts
            </Text>
            <Text className="text-gray-500 text-center">
              Add items to cart from the sales screen
            </Text>
          </View>
        ) : (
          <View className="pb-20 pt-4">
            {carts.map((cart) => {
              const isExpanded = expandedCart === cart._id.toString();
              const grandTotal = calculateCartGrandTotal(cart);

              return (
                <TouchableOpacity
                  key={cart._id.toString()}
                  onPress={() =>
                    setExpandedCart(isExpanded ? null : cart._id.toString())
                  }
                  className="bg-white rounded-2xl mb-4 shadow-sm border border-gray-100"
                  activeOpacity={0.7}
                >
                  <View className="p-4">
                    {/* Cart Header */}
                    <View className="flex-row items-start justify-between mb-3">
                      <View className="flex-1">
                        {cart.queueNumber && (
                          <View className="bg-blue-100 px-2 py-1 rounded-full self-start mb-2">
                            <Text className="text-blue-700 text-xs font-semibold">
                              Queue #{cart.queueNumber}
                            </Text>
                          </View>
                        )}
                        <Text className="text-gray-900 font-semibold text-base">
                          {cart.customerName ||
                            `Cart #${cart._id.toString().slice(-6)}`}
                        </Text>
                        {cart.tableNumber && (
                          <Text className="text-gray-500 text-sm">
                            Table {cart.tableNumber} •{" "}
                            {cart.orderType === "dineIn"
                              ? "Dine In"
                              : "Take Away"}
                          </Text>
                        )}
                        <Text className="text-gray-500 text-xs mt-1">
                          {formatDate(cart.createdAt)}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-2">
                        <Text className="text-blue-600 font-bold text-lg">
                          Rp {grandTotal.toLocaleString("id-ID")}
                        </Text>
                        <Ionicons
                          name={isExpanded ? "chevron-up" : "chevron-down"}
                          size={20}
                          color="#6B7280"
                        />
                      </View>
                    </View>

                    {/* Cart Summary */}
                    <View className="flex-row items-center">
                      <Ionicons name="cube-outline" size={16} color="#6B7280" />
                      <Text className="text-gray-600 text-sm ml-1">
                        {cart.items.length} items
                      </Text>
                    </View>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <View className="border-t border-gray-100 pt-3 mt-3">
                        {/* Items List */}
                        <Text className="text-gray-700 font-semibold text-sm mb-2">
                          Items:
                        </Text>

                        {cart.items.map((item, index) => (
                          <View key={index} className="mb-2 ml-3">
                            <View className="flex-row justify-between">
                              <Text className="text-gray-700 flex-1">
                                {item.productName}
                              </Text>
                              <Text className="text-gray-900 font-medium">
                                Rp{" "}
                                {calculateItemTotal(item).toLocaleString(
                                  "id-ID"
                                )}
                              </Text>
                            </View>
                            <Text className="text-gray-500 text-xs">
                              {item.quantity} {item.unit} × Rp{" "}
                              {item.unitPrice.toLocaleString("id-ID")}
                              {item.discount > 0 && ` (-${item.discount}%)`}
                            </Text>
                          </View>
                        ))}

                        {/* Totals */}
                        <View className="border-t border-gray-100 mt-3 pt-3">
                          <View className="flex-row justify-between mb-1">
                            <Text className="text-gray-600 text-sm">
                              Subtotal
                            </Text>
                            <Text className="text-gray-900">
                              Rp{" "}
                              {calculateCartSubtotal(cart).toLocaleString(
                                "id-ID"
                              )}
                            </Text>
                          </View>
                          {calculateCartTotalDiscount(cart) > 0 && (
                            <View className="flex-row justify-between mb-1">
                              <Text className="text-red-600 text-sm">
                                Total Discount
                              </Text>
                              <Text className="text-red-600">
                                - Rp{" "}
                                {calculateCartTotalDiscount(
                                  cart
                                ).toLocaleString("id-ID")}
                              </Text>
                            </View>
                          )}
                          <View className="flex-row justify-between">
                            <Text className="text-gray-900 font-semibold">
                              Grand Total
                            </Text>
                            <Text className="text-blue-600 font-bold text-lg">
                              Rp {grandTotal.toLocaleString("id-ID")}
                            </Text>
                          </View>
                        </View>

                        {/* Action Buttons */}
                        <View className="flex-row gap-2 mt-4">
                          <TouchableOpacity
                            onPress={() => handleCancelCart(cart)}
                            className="bg-red-50 px-4 py-3 rounded-xl flex-row items-center justify-center"
                          >
                            <Ionicons
                              name="close-circle-outline"
                              size={18}
                              color="#EF4444"
                            />
                            <Text className="text-red-600 font-semibold ml-1">
                              Cancel
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => {
                              setEditingCart(cart);
                              setShowEditModal(true);
                            }}
                            className="flex-1 bg-blue-50 py-3 rounded-xl"
                          >
                            <Text className="text-blue-600 font-semibold text-center">
                              Edit
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => handleCheckout(cart)}
                            className="flex-1 py-3 rounded-xl overflow-hidden"
                          >
                            <LinearGradient
                              colors={["#10B981", "#059669"]}
                              className="absolute inset-0"
                            />
                            <View className="flex-row items-center justify-center">
                              <Ionicons
                                name="checkmark-circle"
                                size={18}
                                color="white"
                              />
                              <Text className="text-white font-semibold ml-1">
                                Complete
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Edit Cart Modal */}
      <EditCartModal
        visible={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingCart(null);
        }}
        cart={editingCart}
        onSuccess={() => {
          setShowEditModal(false);
          setEditingCart(null);
        }}
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        onPress={() => navigation.navigate("Sales")}
        className="absolute bottom-6 right-6 w-14 h-14 rounded-full overflow-hidden shadow-lg"
      >
        <LinearGradient
          colors={["#3B82F6", "#2563EB"]}
          className="w-full h-full items-center justify-center"
        >
          <Ionicons name="add" size={28} color="white" />
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
