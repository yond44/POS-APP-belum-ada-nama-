import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRealm, useQuery } from "@realm/react";
import DateTimePicker from "@react-native-community/datetimepicker";

export default function BillScreen({ navigation }) {
  const realm = useRealm();
  const transactions = useQuery("Transaction").sorted("createdAt", true);

  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [expandedTransaction, setExpandedTransaction] = useState(null);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  // Filter transactions by selected date
  const filteredTransactions = useMemo(() => {
    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    return transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.date);
      return transactionDate >= startOfDay && transactionDate <= endOfDay;
    });
  }, [transactions, selectedDate]);

  // Calculate daily statistics
  const dailyStats = useMemo(() => {
    const totalRevenue = filteredTransactions.reduce(
      (sum, t) => sum + t.grandTotal,
      0
    );
    const totalTransactions = filteredTransactions.length;
    const totalItems = filteredTransactions.reduce(
      (sum, t) => sum + t.itemCount,
      0
    );
    const totalDiscount = filteredTransactions.reduce(
      (sum, t) => sum + t.totalDiscount,
      0
    );
    const averageTransaction =
      totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    return {
      totalRevenue,
      totalTransactions,
      totalItems,
      totalDiscount,
      averageTransaction,
    };
  }, [filteredTransactions]);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isToday = (date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const navigateDate = (days) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  const handleDateChange = (event, date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
    }
  };

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case "cash":
        return "cash-outline";
      case "card":
        return "card-outline";
      case "transfer":
        return "swap-horizontal-outline";
      default:
        return "wallet-outline";
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case "paid":
        return {
          bg: "bg-green-100",
          text: "text-green-700",
          icon: "checkmark-circle",
        };
      case "pending":
        return { bg: "bg-yellow-100", text: "text-yellow-700", icon: "time" };
      case "partial":
        return {
          bg: "bg-orange-100",
          text: "text-orange-700",
          icon: "pie-chart",
        };
      default:
        return {
          bg: "bg-gray-100",
          text: "text-gray-700",
          icon: "help-circle",
        };
    }
  };

  const handlePrintBill = (transaction) => {
    Alert.alert(
      "Print Bill",
      `Print bill for ${transaction.transactionNumber}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Print",
          onPress: () => {
            Alert.alert("Success", "Bill sent to printer");
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <LinearGradient
        colors={["#3B82F6", "#2563EB"]}
        className="px-6 pt-4 pb-6 rounded-b-[32px]"
      >
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text className="text-white text-xl font-bold">Bills</Text>
          <TouchableOpacity
            onPress={() => setSelectedDate(new Date())}
            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
          >
            <Ionicons name="today" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Date Selector */}
        <View className="bg-white/10 rounded-2xl p-4 backdrop-blur">
          <View className="flex-row items-center justify-between mb-3">
            <TouchableOpacity
              onPress={() => navigateDate(-1)}
              className="w-8 h-8 bg-white/20 rounded-full items-center justify-center"
            >
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              className="flex-row items-center bg-white/20 px-4 py-2 rounded-xl"
            >
              <Ionicons name="calendar-outline" size={20} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-2">
                {isToday(selectedDate) ? "Today" : formatDate(selectedDate)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigateDate(1)}
              className="w-8 h-8 bg-white/20 rounded-full items-center justify-center"
              disabled={isToday(selectedDate)}
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={isToday(selectedDate) ? "#FFFFFF60" : "#FFFFFF"}
              />
            </TouchableOpacity>
          </View>

          {/* Daily Stats */}
          <View className="flex-row flex-wrap gap-2">
            <View className="flex-1 min-w-[45%] bg-white/10 rounded-xl p-3">
              <View className="flex-row items-center justify-between">
                <Ionicons name="cash" size={20} color="#FFFFFF" />
                <Text className="text-white/80 text-xs">Revenue</Text>
              </View>
              <Text className="text-white font-bold text-lg mt-1">
                Rp {dailyStats.totalRevenue.toLocaleString("id-ID")}
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white/10 rounded-xl p-3">
              <View className="flex-row items-center justify-between">
                <Ionicons name="receipt" size={20} color="#FFFFFF" />
                <Text className="text-white/80 text-xs">Bills</Text>
              </View>
              <Text className="text-white font-bold text-lg mt-1">
                {dailyStats.totalTransactions}
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white/10 rounded-xl p-3">
              <View className="flex-row items-center justify-between">
                <Ionicons name="cart" size={20} color="#FFFFFF" />
                <Text className="text-white/80 text-xs">Items Sold</Text>
              </View>
              <Text className="text-white font-bold text-lg mt-1">
                {dailyStats.totalItems}
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white/10 rounded-xl p-3">
              <View className="flex-row items-center justify-between">
                <Ionicons name="analytics" size={20} color="#FFFFFF" />
                <Text className="text-white/80 text-xs">Avg Bill</Text>
              </View>
              <Text className="text-white font-bold text-lg mt-1">
                Rp{" "}
                {Math.round(dailyStats.averageTransaction).toLocaleString(
                  "id-ID"
                )}
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Transaction List */}
      <ScrollView
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredTransactions.length === 0 ? (
          <View className="flex-1 items-center justify-center py-20">
            <View className="w-24 h-24 bg-gray-100 rounded-full items-center justify-center mb-4">
              <Ionicons
                name="document-text-outline"
                size={48}
                color="#9CA3AF"
              />
            </View>
            <Text className="text-gray-900 font-semibold text-lg mb-2">
              No bills found
            </Text>
            <Text className="text-gray-500 text-center">
              No transactions for {formatDate(selectedDate)}
            </Text>
          </View>
        ) : (
          <View className="pb-20 pt-4">
            {filteredTransactions.map((transaction) => {
              const isExpanded =
                expandedTransaction === transaction._id.toString();
              const statusStyle = getPaymentStatusColor(
                transaction.paymentStatus
              );
              const items = JSON.parse(transaction.items);

              return (
                <TouchableOpacity
                  key={transaction._id.toString()}
                  onPress={() =>
                    setExpandedTransaction(
                      isExpanded ? null : transaction._id.toString()
                    )
                  }
                  className="bg-white rounded-2xl mb-4 shadow-sm border border-gray-100"
                  activeOpacity={0.7}
                >
                  <View className="p-4">
                    {/* Transaction Header */}
                    <View className="flex-row items-start justify-between mb-3">
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2 mb-1">
                          <Text className="text-gray-900 font-bold text-base">
                            {transaction.transactionNumber}
                          </Text>
                          <View
                            className={`${statusStyle.bg} px-2 py-0.5 rounded-full flex-row items-center`}
                          >
                            <Ionicons
                              name={statusStyle.icon}
                              size={12}
                              color={statusStyle.text.replace("text-", "")}
                            />
                            <Text
                              className={`${statusStyle.text} text-xs font-semibold ml-1 capitalize`}
                            >
                              {transaction.paymentStatus}
                            </Text>
                          </View>
                        </View>
                        {transaction.customerName && (
                          <Text className="text-gray-700 text-sm font-medium">
                            {transaction.customerName}
                          </Text>
                        )}
                        <View className="flex-row items-center gap-3 mt-1">
                          {transaction.tableNumber && (
                            <View className="flex-row items-center">
                              <Ionicons
                                name="restaurant-outline"
                                size={12}
                                color="#6B7280"
                              />
                              <Text className="text-gray-500 text-xs ml-1">
                                Table {transaction.tableNumber}
                              </Text>
                            </View>
                          )}
                          <View className="flex-row items-center">
                            <Ionicons
                              name="time-outline"
                              size={12}
                              color="#6B7280"
                            />
                            <Text className="text-gray-500 text-xs ml-1">
                              {formatTime(transaction.date)}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <View className="items-end">
                        <Text className="text-blue-600 font-bold text-lg">
                          Rp {transaction.grandTotal.toLocaleString("id-ID")}
                        </Text>
                        <View className="flex-row items-center mt-1">
                          <Ionicons
                            name={getPaymentMethodIcon(
                              transaction.paymentMethod
                            )}
                            size={14}
                            color="#6B7280"
                          />
                          <Text className="text-gray-500 text-xs ml-1 capitalize">
                            {transaction.paymentMethod}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Quick Summary */}
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className="flex-row items-center">
                          <Ionicons
                            name="cube-outline"
                            size={14}
                            color="#6B7280"
                          />
                          <Text className="text-gray-600 text-sm ml-1">
                            {transaction.itemCount} items
                          </Text>
                        </View>
                        <View
                          className={`px-2 py-0.5 rounded-full ${
                            transaction.orderType === "dineIn"
                              ? "bg-blue-100"
                              : "bg-orange-100"
                          }`}
                        >
                          <Text
                            className={`text-xs font-medium ${
                              transaction.orderType === "dineIn"
                                ? "text-blue-700"
                                : "text-orange-700"
                            }`}
                          >
                            {transaction.orderType === "dineIn"
                              ? "Dine In"
                              : "Take Away"}
                          </Text>
                        </View>
                      </View>
                      <Ionicons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={20}
                        color="#6B7280"
                      />
                    </View>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <View className="border-t border-gray-100 mt-3 pt-3">
                        {/* Items List */}
                        <Text className="text-gray-700 font-semibold text-sm mb-2">
                          Order Items:
                        </Text>
                        {items.map((item, index) => (
                          <View key={index} className="mb-2 ml-3">
                            <View className="flex-row justify-between">
                              <Text className="text-gray-700 flex-1">
                                {item.productName}
                              </Text>
                              <Text className="text-gray-900 font-medium">
                                Rp {item.total.toLocaleString("id-ID")}
                              </Text>
                            </View>
                            <Text className="text-gray-500 text-xs">
                              {item.quantity} {item.unit} × Rp{" "}
                              {item.unitPrice.toLocaleString("id-ID")}
                              {item.discount > 0 && ` (-${item.discount}%)`}
                            </Text>
                          </View>
                        ))}

                        {/* Bill Breakdown */}
                        <View className="border-t border-gray-100 mt-3 pt-3">
                          <View className="flex-row justify-between mb-1">
                            <Text className="text-gray-600 text-sm">
                              Subtotal
                            </Text>
                            <Text className="text-gray-900">
                              Rp {transaction.subtotal.toLocaleString("id-ID")}
                            </Text>
                          </View>

                          {transaction.itemDiscounts > 0 && (
                            <View className="flex-row justify-between mb-1">
                              <Text className="text-red-600 text-sm">
                                Item Discounts
                              </Text>
                              <Text className="text-red-600">
                                - Rp{" "}
                                {transaction.itemDiscounts.toLocaleString(
                                  "id-ID"
                                )}
                              </Text>
                            </View>
                          )}

                          {transaction.globalDiscount > 0 && (
                            <View className="flex-row justify-between mb-1">
                              <Text className="text-red-600 text-sm">
                                Global Discount ({transaction.globalDiscount}%)
                              </Text>
                              <Text className="text-red-600">
                                - Rp{" "}
                                {(
                                  (transaction.subtotal *
                                    transaction.globalDiscount) /
                                  100
                                ).toLocaleString("id-ID")}
                              </Text>
                            </View>
                          )}

                          {transaction.totalDiscount > 0 && (
                            <View className="flex-row justify-between mb-1">
                              <Text className="text-red-600 text-sm font-semibold">
                                Total Discount
                              </Text>
                              <Text className="text-red-600 font-semibold">
                                - Rp{" "}
                                {transaction.totalDiscount.toLocaleString(
                                  "id-ID"
                                )}
                              </Text>
                            </View>
                          )}

                          <View className="flex-row justify-between mt-2 pt-2 border-t border-gray-200">
                            <Text className="text-gray-900 font-bold">
                              Grand Total
                            </Text>
                            <Text className="text-blue-600 font-bold text-lg">
                              Rp{" "}
                              {transaction.grandTotal.toLocaleString("id-ID")}
                            </Text>
                          </View>

                          {/* Payment Info */}
                          {transaction.paymentStatus === "paid" && (
                            <View className="mt-3 pt-3 border-t border-gray-100">
                              <View className="flex-row justify-between mb-1">
                                <Text className="text-gray-600 text-sm">
                                  Amount Paid
                                </Text>
                                <Text className="text-gray-900">
                                  Rp{" "}
                                  {transaction.amountPaid.toLocaleString(
                                    "id-ID"
                                  )}
                                </Text>
                              </View>
                              {transaction.change > 0 && (
                                <View className="flex-row justify-between">
                                  <Text className="text-gray-600 text-sm">
                                    Change
                                  </Text>
                                  <Text className="text-green-600 font-semibold">
                                    Rp{" "}
                                    {transaction.change.toLocaleString("id-ID")}
                                  </Text>
                                </View>
                              )}
                            </View>
                          )}
                        </View>

                        {/* Additional Info */}
                        {(transaction.notes || transaction.servedBy) && (
                          <View className="border-t border-gray-100 mt-3 pt-3">
                            {transaction.servedBy && (
                              <View className="flex-row items-center mb-2">
                                <Ionicons
                                  name="person-outline"
                                  size={14}
                                  color="#6B7280"
                                />
                                <Text className="text-gray-600 text-sm ml-2">
                                  Served by: {transaction.servedBy}
                                </Text>
                              </View>
                            )}
                            {transaction.notes && (
                              <View className="flex-row items-start">
                                <Ionicons
                                  name="document-text-outline"
                                  size={14}
                                  color="#6B7280"
                                />
                                <Text className="text-gray-600 text-sm ml-2 flex-1">
                                  Note: {transaction.notes}
                                </Text>
                              </View>
                            )}
                          </View>
                        )}

                        {/* Action Button */}
                        <TouchableOpacity
                          onPress={() => handlePrintBill(transaction)}
                          className="mt-4 bg-blue-50 py-3 rounded-xl flex-row items-center justify-center"
                        >
                          <Ionicons
                            name="print-outline"
                            size={18}
                            color="#3B82F6"
                          />
                          <Text className="text-blue-600 font-semibold ml-2">
                            Print Bill
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
          maximumDate={new Date()}
        />
      )}
    </SafeAreaView>
  );
}
