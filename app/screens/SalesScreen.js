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
import { useRealm, useQuery } from "@realm/react";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AddTransactionModal from "../modals/AddSalesModal";
import FilterModal from "../modals/FilterModal";
import StatsHeader from "../components/StatHeader";

export default function SalesScreen() {
  const realm = useRealm();
  const reports = useQuery("SalesReport");

  const [addSaleModalVisible, setAddSaleModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  // Filter states
  const [filterType, setFilterType] = useState("day");
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Helper functions for date filtering
  const getStartOfDay = (date) => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    return start;
  };

  const getEndOfDay = (date) => {
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return end;
  };

  const getStartOfWeek = (date) => {
    const start = new Date(date);
    const day = start.getDay();
    const diff = start.getDate() - day;
    start.setDate(diff);
    start.setHours(0, 0, 0, 0);
    return start;
  };

  const getEndOfWeek = (date) => {
    const end = new Date(date);
    const day = end.getDay();
    const diff = end.getDate() - day + 6;
    end.setDate(diff);
    end.setHours(23, 59, 59, 999);
    return end;
  };

  const getStartOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  };

  const getEndOfMonth = (date) => {
    return new Date(
      date.getFullYear(),
      date.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    );
  };

  const getStartOfYear = (date) => {
    return new Date(date.getFullYear(), 0, 1);
  };

  const getEndOfYear = (date) => {
    return new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
  };

  // Filtered reports based on selected filter
  const filteredReports = useMemo(() => {
    const reportsArray = Array.from(reports);
    const sortedReports = reportsArray.sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );

    if (filterType === "all") {
      return sortedReports;
    }

    return sortedReports.filter((report) => {
      const reportDate = new Date(report.date);

      switch (filterType) {
        case "day":
          const dayStart = new Date(selectedDate);
          dayStart.setHours(0, 0, 0, 0);
          const dayEnd = new Date(selectedDate);
          dayEnd.setHours(23, 59, 59, 999);
          return reportDate >= dayStart && reportDate <= dayEnd;

        case "range":
        case "week":
        case "month":
        case "year":
          return reportDate >= startDate && reportDate <= endDate;

        default:
          return true;
      }
    });
  }, [reports, filterType, selectedDate, startDate, endDate]);
  // Calculate statistics based on filtered data
  const totalSalesAmount = filteredReports.reduce((sum, r) => sum + r.total, 0);
  const totalQuantitySold = filteredReports.reduce(
    (sum, r) => sum + r.quantity,
    0
  );

  const todaySales = reports.filter((sale) => {
    const today = new Date();
    const saleDate = new Date(sale.date);
    return saleDate.toDateString() === today.toDateString();
  });

  const getFilterLabel = () => {
    if (filterType === "all") return "All Time";

    // Add null check for selectedDate
    if (!selectedDate) return "";

    const dateOptions = {
      day: { day: "numeric", month: "short", year: "numeric" },
      week: { day: "numeric", month: "short" },
      month: { month: "long", year: "numeric" },
      year: { year: "numeric" },
    };

    if (filterType === "week") {
      const startDate = getStartOfWeek(selectedDate);
      const endDate = getEndOfWeek(selectedDate);
      return `${startDate.toLocaleDateString("en-US", dateOptions.week)} - ${endDate.toLocaleDateString("en-US", dateOptions.week)}`;
    }

    return selectedDate.toLocaleDateString("en-US", dateOptions[filterType]);
  };

  const handleFilterSelect = (filter) => {
    setFilterType(filter);
    if (filter !== "all") {
      setSelectedDate(new Date());
    }
  };

  // Add this function before the return statement, after the handleFilterSelect function:

  const handleFilterApply = (filterData) => {
    setFilterType(filterData.type);

    switch (filterData.type) {
      case "day":
        setSelectedDate(filterData.date);
        break;
      case "range":
        // Handle date range
        setStartDate(filterData.startDate);
        setEndDate(filterData.endDate);
        break;
      case "week":
        setStartDate(filterData.startDate);
        setEndDate(filterData.endDate);
        break;
      case "month":
        // Create start and end dates for the month
        const monthStart = new Date(filterData.year, filterData.month, 1);
        const monthEnd = new Date(
          filterData.year,
          filterData.month + 1,
          0,
          23,
          59,
          59,
          999
        );
        setStartDate(monthStart);
        setEndDate(monthEnd);
        break;
      case "year":
        // Create start and end dates for the year
        const yearStart = new Date(filterData.year, 0, 1);
        const yearEnd = new Date(filterData.year, 11, 31, 23, 59, 59, 999);
        setStartDate(yearStart);
        setEndDate(yearEnd);
        break;
      case "all":
        // Reset dates
        setFilterType("all");
        break;
    }

    setFilterModalVisible(false);
  };

  const deleteSale = (saleId, productId, quantity) => {
    Alert.alert("Delete Sale", "This will restore product stock. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        onPress: () => {
          try {
            realm.write(() => {
              const saleToDelete = realm.objectForPrimaryKey(
                "SalesReport",
                saleId
              );
              if (saleToDelete) {
                realm.delete(saleToDelete);
              }

              const product = realm.objectForPrimaryKey("Product", productId);
              if (product) {
                product.stock += quantity;
                product.updatedAt = new Date();
              }
            });
            Alert.alert("Success", "Sale deleted and stock restored!");
          } catch (error) {
            Alert.alert("Error", "Failed to delete: " + error.message);
          }
        },
        style: "destructive",
      },
    ]);
  };

  const renderSale = ({ item }) => (
    <TouchableOpacity activeOpacity={0.95} className="mb-4 mx-5">
      <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
        <View className="flex-row justify-between items-start mb-4">
          <View className="flex-1">
            <View className="flex-row items-center gap-2 mb-1">
              <Text className="font-bold text-gray-900 text-lg">
                {item.productName}
              </Text>
              {item.discount > 0 && (
                <View className="bg-red-500/10 px-3 py-1 rounded-full">
                  <Text className="text-red-600 text-xs font-semibold">
                    -{item.discount}% OFF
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
            onPress={() => deleteSale(item._id, item.productId, item.quantity)}
            className="w-9 h-9 bg-red-50 rounded-xl items-center justify-center"
          >
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 bg-gray-50 p-3 rounded-2xl">
            <Text className="text-gray-500 text-xs mb-1">Quantity</Text>
            <Text className="text-gray-900 font-bold text-base">
              {item.quantity} {item.unit}
            </Text>
          </View>

          <View className="flex-1 bg-gray-50 p-3 rounded-2xl">
            <Text className="text-gray-500 text-xs mb-1">Unit Price</Text>
            <Text className="text-gray-900 font-bold text-base">
              Rp {item.unitPrice.toLocaleString("id-ID")}
            </Text>
          </View>

          <View className="flex-1 bg-green-50 p-3 rounded-2xl">
            <Text className="text-green-600 text-xs mb-1">Total</Text>
            <Text className="text-green-700 font-bold text-base">
              Rp {item.total.toLocaleString("id-ID")}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const ListHeaderComponent = () => {
    const stats = [
      {
        label: "Today",
        value: todaySales.length,
        icon: "today",
        minWidth: 120,
      },
      {
        label: "Revenue",
        value: `Rp ${totalSalesAmount.toLocaleString("id-ID")}`,
        icon: "cash",
        minWidth: 180,
        textSize: "text-lg",
        adjustFont: true,
      },
      {
        label: "Items Sold",
        value: totalQuantitySold,
        icon: "cart",
        minWidth: 120,
      },
    ];

    const bottomSection = (
      <View className="px-5 pb-3 pt-1">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-gray-900 font-bold text-lg">
              Recent Sales
            </Text>
            <Text className="text-gray-500 text-sm mt-0.5">
              {filteredReports.length} transactions
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setFilterModalVisible(true)}
            className="px-3 py-2 bg-white rounded-xl border border-gray-200 flex-row items-center"
          >
            <Ionicons name="filter" size={16} color="#6B7280" />
            <Text className="text-gray-600 text-sm font-medium ml-1">
              Filter
            </Text>
          </TouchableOpacity>
        </View>

        {/* Active Filter Display */}
        {filterType !== "all" && (
          <View className="mt-3 flex-row items-center">
            <View className="bg-blue-100 px-3 py-2 rounded-xl flex-row items-center">
              <Ionicons name="funnel" size={14} color="#3B82F6" />
              <Text className="ml-2 text-blue-700 text-sm font-medium">
                {getFilterLabel()}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setFilterType("all");
                  setSelectedDate(new Date());
                }}
                className="ml-2 p-1"
              >
                <Ionicons name="close-circle" size={16} color="#3B82F6" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );

    return (
      <StatsHeader
        subtitle="Sales Management"
        title="Daily Sales"
        onAddPress={() => setAddSaleModalVisible(true)}
        stats={stats}
        actionButton={{
          icon: "add-circle",
          text: "Add New Sale",
          onPress: () => setAddSaleModalVisible(true),
        }}
        bottomSection={bottomSection}
      />
    );
  };

  const ListEmptyComponent = () => (
    <View className="mx-5 mt-10">
      <View className="bg-white rounded-3xl p-12 items-center border border-gray-100">
        <View className="w-20 h-20 bg-gray-100 rounded-full items-center justify-center mb-4">
          <Ionicons name="receipt-outline" size={40} color="#9CA3AF" />
        </View>
        <Text className="text-gray-900 font-bold text-lg mb-2">
          {filterType === "all" ? "No sales yet" : "No sales found"}
        </Text>
        <Text className="text-gray-500 text-sm text-center mb-6">
          {filterType === "all"
            ? "Start by adding your first sale transaction"
            : `No transactions for ${getFilterLabel()}`}
        </Text>
        <TouchableOpacity
          onPress={() => setAddSaleModalVisible(true)}
          className="bg-blue-600 px-6 py-3 rounded-2xl"
        >
          <Text className="text-white font-semibold">Add Sale</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const ListFooterComponent = () => (
    <>
      {filteredReports.length > 0 && (
        <View className="px-5 pb-20">
          <Text className="text-gray-900 font-bold text-lg mb-3">
            {filterType === "all" ? "Overall" : getFilterLabel()} Analytics
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-green-50 rounded-xl items-center justify-center">
                  <Ionicons name="trending-up" size={20} color="#16A34A" />
                </View>
                <Text className="text-green-600 text-xs font-semibold">
                  REVENUE
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {totalSalesAmount >= 1000000
                  ? `Rp ${(totalSalesAmount / 1000000).toFixed(1)}M`
                  : totalSalesAmount >= 1000
                    ? `Rp ${(totalSalesAmount / 1000).toFixed(1)}K`
                    : `Rp ${totalSalesAmount.toLocaleString("id-ID")}`}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Total earnings</Text>
            </View>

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
                {filteredReports.length}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Total sales</Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-purple-50 rounded-xl items-center justify-center">
                  <Ionicons name="cart" size={20} color="#9333EA" />
                </View>
                <Text className="text-purple-600 text-xs font-semibold">
                  ITEMS SOLD
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {totalQuantitySold}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Total quantity</Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-amber-50 rounded-xl items-center justify-center">
                  <Ionicons name="time" size={20} color="#F59E0B" />
                </View>
                <Text className="text-amber-600 text-xs font-semibold">
                  PERIOD
                </Text>
              </View>
              <Text className="text-lg font-bold text-gray-900">
                {filterType === "all"
                  ? "All Time"
                  : filterType
                    ? filterType.charAt(0).toUpperCase() + filterType.slice(1)
                    : "Day"}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                {getFilterLabel()}
              </Text>
            </View>
          </View>
        </View>
      )}
    </>
  );

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-gray-50"
    >
      <FlatList
        data={filteredReports}
        keyExtractor={(item) => item._id.toString()}
        renderItem={renderSale}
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

      {/* Floating Action Button */}
      <View className="absolute bottom-6 right-5">
        <TouchableOpacity
          onPress={() => setAddSaleModalVisible(true)}
          activeOpacity={0.9}
          className="w-14 h-14 rounded-full shadow-lg overflow-hidden"
        >
          <LinearGradient
            colors={["#3B82F6", "#2563EB"]}
            className="w-full h-full items-center justify-center"
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Add Transaction Modal */}
      <AddTransactionModal
        visible={addSaleModalVisible}
        onClose={() => setAddSaleModalVisible(false)}
        onSuccess={() => {
          // Optional: Add any additional logic after successful sale
        }}
      />

      {/* Filter Modal - Using your existing FilterModal component */}

      <FilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        onApply={handleFilterApply}
        currentFilter={{
          type: filterType,
          date: selectedDate,
        }}
      />
    </SafeAreaView>
  );
}
