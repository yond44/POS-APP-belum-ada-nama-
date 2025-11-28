import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useRealm } from "@realm/react";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AddTransactionModal from "../modals/AddTransactionModal";
import FilterModal from "../modals/FilterModal";

export default function AccountingScreen() {
  const realm = useRealm();
  const reports = useQuery("SalesReport");
  const products = useQuery("Product");
  const accountingRecords = useQuery("Accounting");

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Filter state - default to current day
  const [filter, setFilter] = useState({
    type: "day",
    date: new Date(),
    startDate: null,
    endDate: null,
    month: null,
    year: null,
  });

  // Apply filter to transactions combining sales reports and accounting records
  const filteredTransactions = useMemo(() => {
    // Combine sales reports and accounting records
    const salesTransactions = reports.map((report) => ({
      ...report,
      isFromSales: true,
      type: "income",
      amount: report.total,
      category: "sales",
      description: report.productName,
    }));

    const allTransactions = [...accountingRecords, ...salesTransactions];

    let filtered = allTransactions;

    if (filter.type !== "all") {
      filtered = filtered.filter((record) => {
        const recordDate = new Date(record.date);

        switch (filter.type) {
          case "day":
            const dayStart = new Date(filter.date);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(filter.date);
            dayEnd.setHours(23, 59, 59, 999);
            return recordDate >= dayStart && recordDate <= dayEnd;

          case "range":
            return (
              recordDate >= filter.startDate && recordDate <= filter.endDate
            );

          case "week":
            return (
              recordDate >= filter.startDate && recordDate <= filter.endDate
            );

          case "month":
            const monthStart = new Date(filter.year, filter.month, 1);
            const monthEnd = new Date(
              filter.year,
              filter.month + 1,
              0,
              23,
              59,
              59,
              999
            );
            return recordDate >= monthStart && recordDate <= monthEnd;

          case "year":
            const yearStart = new Date(filter.year, 0, 1);
            const yearEnd = new Date(filter.year, 11, 31, 23, 59, 59, 999);
            return recordDate >= yearStart && recordDate <= yearEnd;

          default:
            return true;
        }
      });
    }

    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [accountingRecords, reports, filter]);

  const handleFilterApply = (filterData) => {
    setFilter(filterData);
    setShowFilterModal(false);
  };

  const getFilterDisplayText = () => {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    switch (filter.type) {
      case "day":
        return filter.date?.toLocaleDateString();
      case "range":
        return `${filter.startDate?.toLocaleDateString()} - ${filter.endDate?.toLocaleDateString()}`;
      case "week":
        return `Week of ${filter.startDate?.toLocaleDateString()}`;
      case "month":
        return `${months[filter.month]} ${filter.year}`;
      case "year":
        return `Year ${filter.year}`;
      case "all":
        return "All Time";
      default:
        return "";
    }
  };
  // Calculate filtered metrics
  const filteredExpenses = filteredTransactions
    .filter((record) => record.type === "expense")
    .reduce((sum, r) => sum + (r.amount || r.total || 0), 0);

  const filteredIncome = filteredTransactions
    .filter((record) => record.type === "income")
    .reduce((sum, r) => sum + (r.amount || r.total || 0), 0);

  const filteredBalance = filteredIncome - filteredExpenses;

  // Calculate sales metrics
  const totalSales = reports.reduce((sum, r) => sum + r.total, 0);
  const totalTransactions = reports.length;
  const averageSale = reports.length > 0 ? totalSales / reports.length : 0;
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.price * (p.stock || 0),
    0
  );

  // Get today's metrics
  const today = new Date();
  const todaySales = reports.filter((r) => {
    const saleDate = new Date(r.date);
    return saleDate.toDateString() === today.toDateString();
  });
  const todayRevenue = todaySales.reduce((sum, r) => sum + r.total, 0);

  // Get today's accounting records
  const todayAccounting = accountingRecords.filter((r) => {
    const recordDate = new Date(r.date);
    return recordDate.toDateString() === today.toDateString();
  });
  const todayIncome = todayAccounting
    .filter((r) => r.type === "income")
    .reduce((sum, r) => sum + r.amount, 0);
  const todayExpenses = todayAccounting
    .filter((r) => r.type === "expense")
    .reduce((sum, r) => sum + r.amount, 0);
  const todayTotal = todayRevenue + todayIncome - todayExpenses;

  // Get this month's metrics
  const thisMonthSales = reports.filter((r) => {
    const saleDate = new Date(r.date);
    return (
      saleDate.getMonth() === today.getMonth() &&
      saleDate.getFullYear() === today.getFullYear()
    );
  });
  const monthRevenue = thisMonthSales.reduce((sum, r) => sum + r.total, 0);

  // Calculate overall expenses and income
  const totalExpenses = accountingRecords
    .filter((record) => record.type === "expense")
    .reduce((sum, r) => sum + r.amount, 0);
  const totalIncome = accountingRecords
    .filter((record) => record.type === "income")
    .reduce((sum, r) => sum + r.amount, 0);

  const netProfit = totalSales + totalIncome - totalExpenses;
  const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

  const deleteTransaction = (item) => {
    const message = item.isFromSales
      ? "This will affect your sales records and inventory. Continue?"
      : "Are you sure you want to delete this transaction?";

    Alert.alert("Delete Transaction", message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        onPress: () => {
          try {
            realm.write(() => {
              if (item.isFromSales) {
                const saleToDelete = realm.objectForPrimaryKey(
                  "SalesReport",
                  item._id
                );
                if (saleToDelete) {
                  realm.delete(saleToDelete);
                }

                // Restore product stock if needed
                const product = realm.objectForPrimaryKey(
                  "Product",
                  item.productId
                );
                if (product) {
                  product.stock += item.quantity;
                  product.updatedAt = new Date();
                }
              } else {
                const transactionToDelete = realm.objectForPrimaryKey(
                  "Accounting",
                  item._id
                );
                if (transactionToDelete) {
                  realm.delete(transactionToDelete);
                }
              }
            });
            Alert.alert("Success", "Transaction deleted!");
          } catch (error) {
            Alert.alert("Error", "Failed to delete transaction");
          }
        },
        style: "destructive",
      },
    ]);
  };

  const renderTransaction = ({ item }) => {
    const isIncome = item.type === "income";
    const isFromSales = item.isFromSales;
    const categoryLabel =
      item.category
        ?.replace(/_/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase()) || "General";

    return (
      <TouchableOpacity activeOpacity={0.95} className="mb-4 mx-5">
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
          <View className="flex-row justify-between items-start mb-4">
            <View className="flex-1">
              <View className="flex-row items-center gap-2 mb-1">
                <View
                  className={`w-2 h-2 rounded-full ${isIncome ? "bg-green-500" : "bg-red-500"}`}
                />
                <Text className="font-bold text-gray-900 text-lg">
                  {item.description || item.productName || categoryLabel}
                </Text>
                <View
                  className={`${isIncome ? "bg-green-500/10" : "bg-red-500/10"} px-2 py-1 rounded-full`}
                >
                  <Text
                    className={`${isIncome ? "text-green-600" : "text-red-600"} text-xs font-semibold`}
                  >
                    {isIncome ? "DEBIT" : "CREDIT"}
                  </Text>
                </View>
                {isFromSales && (
                  <View className="bg-blue-500/10 px-2 py-1 rounded-full">
                    <Text className="text-blue-600 text-xs font-semibold">
                      SALE
                    </Text>
                  </View>
                )}
              </View>
              <Text className="text-gray-400 text-xs">
                {new Date(item.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => deleteTransaction(item)}
              className="w-9 h-9 bg-red-50 rounded-xl items-center justify-center"
            >
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center">
              <Text className="text-gray-500 text-sm mr-2">Amount:</Text>
              <Text
                className={`font-bold text-lg ${isIncome ? "text-green-600" : "text-red-600"}`}
              >
                {isIncome ? "+" : "-"} Rp{" "}
                {(item.amount || item.total || 0).toLocaleString("id-ID")}
              </Text>
            </View>
            <View
              className={`px-3 py-1 rounded-lg ${isIncome ? "bg-green-50" : "bg-red-50"}`}
            >
              <Text
                className={`text-xs font-medium ${isIncome ? "text-green-700" : "text-red-700"}`}
              >
                {categoryLabel}
              </Text>
            </View>
          </View>

          {isFromSales && (
            <View className="mt-3 pt-3 border-t border-gray-100">
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-gray-500 text-xs">Quantity</Text>
                  <Text className="text-gray-900 font-medium">
                    {item.quantity} {item.unit || "pcs"}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-gray-500 text-xs">Unit Price</Text>
                  <Text className="text-gray-900 font-medium">
                    Rp {item.unitPrice?.toLocaleString("id-ID") || "0"}
                  </Text>
                </View>
                {item.discount > 0 && (
                  <View className="flex-1">
                    <Text className="text-gray-500 text-xs">Discount</Text>
                    <Text className="text-gray-900 font-medium">
                      {item.discount}%
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const ListHeaderComponent = () => (
    <>
      {/* Header Gradient */}
      <LinearGradient
        colors={["#3B82F6", "#2563EB"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="px-6 pt-4 pb-8 rounded-b-[32px]"
      >
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-white/80 text-sm font-medium">
              Financial Overview
            </Text>
            <Text className="text-white text-3xl font-bold mt-1">
              Accounting
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAddModal(true)}
            className="w-12 h-12 bg-white/20 rounded-2xl items-center justify-center"
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Enhanced Filter Info Bar */}
        <View className="bg-white/10 rounded-2xl p-3 mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <Ionicons name="filter" size={16} color="#FFFFFF" />
              <Text
                className="text-white/90 text-sm ml-2 flex-1"
                numberOfLines={1}
              >
                Showing: {getFilterDisplayText()}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowFilterModal(true)}
              className="bg-white/20 px-3 py-1 rounded-lg ml-2"
            >
              <Text className="text-white text-xs font-semibold">Change</Text>
            </TouchableOpacity>
          </View>

          {/* Show date range info for range and week filters */}
          {(filter.type === "range" || filter.type === "week") && (
            <View className="mt-2 flex-row items-center">
              <Ionicons name="calendar-outline" size={14} color="#FFFFFF80" />
              <Text className="text-white/60 text-xs ml-2">
                {(() => {
                  const days =
                    filter.endDate && filter.startDate
                      ? Math.ceil(
                          (filter.endDate - filter.startDate) /
                            (1000 * 60 * 60 * 24)
                        ) + 1
                      : 0;
                  return `${days} days selected`;
                })()}
              </Text>
            </View>
          )}
        </View>

        {/* Filtered Stats Cards */}
        {/* Filtered Stats Cards */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-3">
            <View className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
              <View className="flex-row items-center">
                <View>
                  <Text className="text-white/70 text-xs font-medium">
                    Income
                  </Text>
                  <Text className="text-white text-lg font-bold mt-1">
                    Rp {filteredIncome.toLocaleString("id-ID")}
                  </Text>
                </View>
                <View className="w-8 h-8 bg-green-500/20 rounded-lg items-center justify-center ml-3">
                  <Ionicons name="arrow-down" size={16} color="#10B981" />
                </View>
              </View>
            </View>

            <View className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
              <View className="flex-row items-center">
                <View>
                  <Text className="text-white/70 text-xs font-medium">
                    Expenses
                  </Text>
                  <Text className="text-white text-lg font-bold mt-1">
                    Rp {filteredExpenses.toLocaleString("id-ID")}
                  </Text>
                </View>
                <View className="w-8 h-8 bg-red-500/20 rounded-lg items-center justify-center ml-3">
                  <Ionicons name="arrow-up" size={16} color="#EF4444" />
                </View>
              </View>
            </View>

            <View className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
              <View className="flex-row items-center">
                <View>
                  <Text className="text-white/70 text-xs font-medium">
                    Balance
                  </Text>
                  <Text className="text-white text-lg font-bold mt-1">
                    {filteredBalance >= 0 ? "+" : ""}Rp{" "}
                    {Math.abs(filteredBalance).toLocaleString("id-ID")}
                  </Text>
                </View>
                <View
                  className={`w-8 h-8 ${filteredBalance >= 0 ? "bg-green-500/20" : "bg-red-500/20"} rounded-lg items-center justify-center ml-3`}
                >
                  <Ionicons
                    name={
                      filteredBalance >= 0 ? "trending-up" : "trending-down"
                    }
                    size={16}
                    color={filteredBalance >= 0 ? "#10B981" : "#EF4444"}
                  />
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>

      {/* Financial Summary Cards */}
      <View className="px-5 py-6">
        <Text className="text-gray-900 font-bold text-lg mb-4">
          Overall Summary
        </Text>

        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-4">
          <View className="flex-row items-center mb-4">
            <View className="w-10 h-10 bg-green-100 rounded-xl items-center justify-center mr-3">
              <Ionicons name="trending-up" size={20} color="#16A34A" />
            </View>
            <Text className="text-gray-900 font-bold text-lg">Revenue</Text>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 bg-green-50 p-3 rounded-2xl">
              <Text className="text-gray-600 text-xs mb-1">Sales</Text>
              <Text className="text-green-600 font-bold">
                Rp {totalSales.toLocaleString("id-ID")}
              </Text>
            </View>
            <View className="flex-1 bg-blue-50 p-3 rounded-2xl">
              <Text className="text-gray-600 text-xs mb-1">Other Income</Text>
              <Text className="text-blue-600 font-bold">
                Rp {totalIncome.toLocaleString("id-ID")}
              </Text>
            </View>
            <View className="flex-1 bg-purple-50 p-3 rounded-2xl">
              <Text className="text-gray-600 text-xs mb-1">Total</Text>
              <Text className="text-purple-600 font-bold">
                Rp {(totalSales + totalIncome).toLocaleString("id-ID")}
              </Text>
            </View>
          </View>
        </View>

        {/* Today's Performance */}
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-4">
          <View className="flex-row items-center mb-4">
            <View className="w-10 h-10 bg-blue-100 rounded-xl items-center justify-center mr-3">
              <Ionicons name="today" size={20} color="#3B82F6" />
            </View>
            <Text className="text-gray-900 font-bold text-lg">
              Today's Activity
            </Text>
          </View>

          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-gray-600 text-sm">Net Today</Text>
              <Text
                className={`font-bold text-xl mt-1 ${todayTotal >= 0 ? "text-green-600" : "text-red-600"}`}
              >
                {todayTotal >= 0 ? "+" : ""}Rp{" "}
                {Math.abs(todayTotal).toLocaleString("id-ID")}
              </Text>
            </View>
            <View className="flex-row gap-2">
              <View className="bg-green-50 px-3 py-2 rounded-xl">
                <Text className="text-green-600 text-xs font-bold">
                  {todaySales.length +
                    todayAccounting.filter((r) => r.type === "income")
                      .length}{" "}
                  IN
                </Text>
              </View>
              <View className="bg-red-50 px-3 py-2 rounded-xl">
                <Text className="text-red-600 text-xs font-bold">
                  {todayAccounting.filter((r) => r.type === "expense").length}{" "}
                  OUT
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Profit Card */}
        <View className="overflow-hidden rounded-3xl mb-4">
          <LinearGradient
            colors={
              netProfit >= 0 ? ["#16A34A", "#15803D"] : ["#DC2626", "#B91C1C"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="p-5"
          >
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-white/90 text-sm font-medium mb-1">
                  Net Profit (All Time)
                </Text>
                <Text className="text-white text-2xl font-bold mb-1">
                  {netProfit >= 0 ? "+" : ""}Rp{" "}
                  {Math.abs(netProfit).toLocaleString("id-ID")}
                </Text>
                <View className="flex-row items-center">
                  <View
                    className={`w-2 h-2 rounded-full mr-2 ${
                      profitMargin >= 0 ? "bg-green-300" : "bg-red-300"
                    }`}
                  />
                  <Text className="text-white/80 text-xs">
                    {profitMargin.toFixed(1)}% margin
                  </Text>
                </View>
              </View>
              <View className="w-14 h-14 bg-white/20 rounded-2xl items-center justify-center">
                <Ionicons
                  name={netProfit >= 0 ? "arrow-up" : "arrow-down"}
                  size={28}
                  color="#FFFFFF"
                />
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Quick Actions */}
        <View className="flex-row gap-3 mb-4">
          <TouchableOpacity
            onPress={() => setShowAddModal(true)}
            className="flex-1 bg-blue-500 py-3 rounded-2xl flex-row items-center justify-center"
          >
            <Ionicons name="add-circle" size={20} color="#FFFFFF" />
            <Text className="text-white font-semibold ml-2">
              Add Transaction
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowFilterModal(true)}
            className="flex-1 bg-white border border-gray-200 rounded-2xl py-3 flex-row items-center justify-center"
          >
            <Ionicons name="filter" size={20} color="#6B7280" />
            <Text className="text-gray-700 font-semibold ml-2">Filter</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Transactions Header */}
      <View className="px-5 pb-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-gray-900 font-bold text-lg">
              Transaction History
            </Text>
            <Text className="text-gray-500 text-sm mt-0.5">
              {filteredTransactions.length} records found
            </Text>
          </View>
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() => setShowFilterModal(true)}
              className="w-9 h-9 bg-white rounded-xl items-center justify-center border border-gray-200"
            >
              <Ionicons name="filter" size={18} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity className="w-9 h-9 bg-white rounded-xl items-center justify-center border border-gray-200">
              <Ionicons name="download-outline" size={18} color="#6B7280" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </>
  );

  const ListFooterComponent = () => (
    <>
      {filteredTransactions.length > 0 && (
        <View className="px-5 pb-20">
          <Text className="text-gray-900 font-bold text-lg mb-3">
            Period Analysis
          </Text>

          {/* Summary Statistics */}
          <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-4">
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-10 bg-blue-100 rounded-xl items-center justify-center mr-3">
                <Ionicons name="stats-chart" size={20} color="#3B82F6" />
              </View>
              <Text className="text-gray-900 font-bold text-lg">
                Statistics
              </Text>
            </View>

            <View className="space-y-3">
              {/* Income Stats */}
              <View className="flex-row justify-between items-center pb-3 border-b border-gray-100">
                <View className="flex-row items-center">
                  <View className="w-3 h-3 bg-green-500 rounded-full mr-2" />
                  <Text className="text-gray-600">Total Income</Text>
                </View>
                <Text className="text-green-600 font-bold">
                  +Rp {filteredIncome.toLocaleString("id-ID")}
                </Text>
              </View>

              {/* Expense Stats */}
              <View className="flex-row justify-between items-center pb-3 border-b border-gray-100">
                <View className="flex-row items-center">
                  <View className="w-3 h-3 bg-red-500 rounded-full mr-2" />
                  <Text className="text-gray-600">Total Expenses</Text>
                </View>
                <Text className="text-red-600 font-bold">
                  -Rp {filteredExpenses.toLocaleString("id-ID")}
                </Text>
              </View>

              {/* Net Balance */}
              <View className="flex-row justify-between items-center pt-2">
                <View className="flex-row items-center">
                  <View
                    className={`w-3 h-3 ${filteredBalance >= 0 ? "bg-green-500" : "bg-red-500"} rounded-full mr-2`}
                  />
                  <Text className="text-gray-900 font-semibold">
                    Net Balance
                  </Text>
                </View>
                <Text
                  className={`font-bold text-lg ${filteredBalance >= 0 ? "text-green-600" : "text-red-600"}`}
                >
                  {filteredBalance >= 0 ? "+" : ""} Rp{" "}
                  {Math.abs(filteredBalance).toLocaleString("id-ID")}
                </Text>
              </View>
            </View>
          </View>

          {/* Category Breakdown */}
          <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-4">
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-10 bg-purple-100 rounded-xl items-center justify-center mr-3">
                <Ionicons name="pie-chart" size={20} color="#9333EA" />
              </View>
              <Text className="text-gray-900 font-bold text-lg">
                By Category
              </Text>
            </View>

            {/* Income Categories */}
            <Text className="text-sm font-semibold text-gray-700 mb-3">
              Income Categories
            </Text>
            <View className="mb-4">
              {(() => {
                const incomeByCategory = {};
                filteredTransactions
                  .filter((t) => t.type === "income")
                  .forEach((t) => {
                    const category = t.category || "general";
                    if (!incomeByCategory[category]) {
                      incomeByCategory[category] = 0;
                    }
                    incomeByCategory[category] += t.amount || t.total || 0;
                  });

                return Object.entries(incomeByCategory).length > 0 ? (
                  Object.entries(incomeByCategory).map(([category, amount]) => (
                    <View
                      key={category}
                      className="flex-row justify-between items-center py-2"
                    >
                      <Text className="text-gray-600 capitalize">
                        {category.replace(/_/g, " ")}
                      </Text>
                      <Text className="text-green-600 font-medium">
                        Rp {amount.toLocaleString("id-ID")}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text className="text-gray-400 text-sm">
                    No income recorded
                  </Text>
                );
              })()}
            </View>

            {/* Expense Categories */}
            <Text className="text-sm font-semibold text-gray-700 mb-3">
              Expense Categories
            </Text>
            <View>
              {(() => {
                const expenseByCategory = {};
                filteredTransactions
                  .filter((t) => t.type === "expense")
                  .forEach((t) => {
                    const category = t.category || "general";
                    if (!expenseByCategory[category]) {
                      expenseByCategory[category] = 0;
                    }
                    expenseByCategory[category] += t.amount || 0;
                  });

                return Object.entries(expenseByCategory).length > 0 ? (
                  Object.entries(expenseByCategory).map(
                    ([category, amount]) => (
                      <View
                        key={category}
                        className="flex-row justify-between items-center py-2"
                      >
                        <Text className="text-gray-600 capitalize">
                          {category.replace(/_/g, " ")}
                        </Text>
                        <Text className="text-red-600 font-medium">
                          Rp {amount.toLocaleString("id-ID")}
                        </Text>
                      </View>
                    )
                  )
                ) : (
                  <Text className="text-gray-400 text-sm">
                    No expenses recorded
                  </Text>
                );
              })()}
            </View>
          </View>

          {/* Performance Metrics */}
          <View className="flex-row flex-wrap gap-3">
            {/* Transactions Count */}
            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-blue-50 rounded-xl items-center justify-center">
                  <Ionicons name="receipt" size={20} color="#3B82F6" />
                </View>
                <Text className="text-blue-600 text-xs font-semibold">
                  TRANSACTIONS
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {filteredTransactions.length}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Total records</Text>
            </View>

            {/* Average Transaction */}
            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-purple-50 rounded-xl items-center justify-center">
                  <Ionicons name="calculator" size={20} color="#9333EA" />
                </View>
                <Text className="text-purple-600 text-xs font-semibold">
                  AVERAGE
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {filteredTransactions.length > 0
                  ? `${((filteredIncome + filteredExpenses) / filteredTransactions.length / 1000).toFixed(1)}K`
                  : "0"}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                Per transaction
              </Text>
            </View>

            {/* Income Ratio */}
            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-green-50 rounded-xl items-center justify-center">
                  <Ionicons name="trending-up" size={20} color="#16A34A" />
                </View>
                <Text className="text-green-600 text-xs font-semibold">
                  INCOME %
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {filteredIncome + filteredExpenses > 0
                  ? `${((filteredIncome / (filteredIncome + filteredExpenses)) * 100).toFixed(0)}%`
                  : "0%"}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Of total flow</Text>
            </View>

            {/* Expense Ratio */}
            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-red-50 rounded-xl items-center justify-center">
                  <Ionicons name="trending-down" size={20} color="#EF4444" />
                </View>
                <Text className="text-red-600 text-xs font-semibold">
                  EXPENSE %
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {filteredIncome + filteredExpenses > 0
                  ? `${((filteredExpenses / (filteredIncome + filteredExpenses)) * 100).toFixed(0)}%`
                  : "0%"}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Of total flow</Text>
            </View>
          </View>

          {/* Chart Placeholder */}
          <View className="mt-6 bg-white rounded-3xl p-12 items-center border border-gray-100">
            <View className="w-20 h-20 bg-gray-100 rounded-full items-center justify-center mb-4">
              <Ionicons name="bar-chart-outline" size={40} color="#9CA3AF" />
            </View>
            <Text className="text-gray-900 font-bold text-lg mb-2">
              Advanced Analytics
            </Text>
            <Text className="text-gray-500 text-sm text-center">
              Charts and detailed reports will be available here
            </Text>
          </View>
        </View>
      )}
    </>
  );

  const ListEmptyComponent = () => (
    <View className="mx-5 mt-10">
      <View className="bg-white rounded-3xl p-12 items-center border border-gray-100">
        <View className="w-20 h-20 bg-gray-100 rounded-full items-center justify-center mb-4">
          <Ionicons name="document-text-outline" size={40} color="#9CA3AF" />
        </View>
        <Text className="text-gray-900 font-bold text-lg mb-2">
          No transactions found
        </Text>
        <Text className="text-gray-500 text-sm text-center">
          {filter.type === "all"
            ? "Add your first debit or credit transaction"
            : `No transactions for the selected ${filter.type}`}
        </Text>
        <TouchableOpacity
          onPress={() => setShowAddModal(true)}
          className="mt-4 bg-blue-500 px-6 py-3 rounded-xl"
        >
          <Text className="text-white font-semibold">Add Transaction</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-gray-50"
    >
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item._id.toString()}
        renderItem={renderTransaction}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        ListEmptyComponent={ListEmptyComponent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: Platform.select({
            ios: 100,
            android: 110,
            default: 100,
          }),
        }}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={10}
      />

      {/* Add Transaction Modal */}
      <AddTransactionModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          // Refresh will happen automatically due to Realm's reactive queries
          setShowAddModal(false);
        }}
      />

      {/* Filter Modal */}
      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        currentFilter={filter}
        onApply={handleFilterApply}
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        onPress={() => setShowAddModal(true)}
        className="absolute bottom-24 right-5"
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        }}
      >
        <LinearGradient
          colors={["#3B82F6", "#2563EB"]}
          className="w-14 h-14 rounded-full items-center justify-center"
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
