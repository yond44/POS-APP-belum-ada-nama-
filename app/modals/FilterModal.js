import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";

export default function FilterModal({
  visible,
  onClose,
  onApply,
  currentFilter,
}) {
  const [filterType, setFilterType] = useState(currentFilter?.type || "day");
  const [selectedDate, setSelectedDate] = useState(
    currentFilter?.date || new Date()
  );
  const [endDate, setEndDate] = useState(currentFilter?.endDate || new Date());
  const [selectedMonth, setSelectedMonth] = useState(
    currentFilter?.month || new Date().getMonth()
  );
  const [selectedYear, setSelectedYear] = useState(
    currentFilter?.year || new Date().getFullYear()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState("date");

  const filterOptions = [
    { id: "day", label: "Single Day", icon: "today" },
    { id: "range", label: "Date Range", icon: "calendar-outline" },
    { id: "week", label: "Week", icon: "calendar" },
    { id: "month", label: "Month", icon: "calendar" },
    { id: "year", label: "Year", icon: "analytics" },
    { id: "all", label: "All Time", icon: "infinite" },
  ];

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

  const years = Array.from(
    { length: 50 },
    (_, i) => new Date().getFullYear() - i
  );

  const handleApply = () => {
    let filterData = { type: filterType };

    switch (filterType) {
      case "day":
        filterData.date = selectedDate;
        break;
      case "range":
        filterData.startDate = selectedDate;
        filterData.endDate = endDate;
        break;
      case "week":
        // Calculate week start and end from selected date
        const weekStart = new Date(selectedDate);
        const day = weekStart.getDay();
        const diff = weekStart.getDate() - day;
        weekStart.setDate(diff);
        weekStart.setHours(0, 0, 0, 0);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        filterData.startDate = weekStart;
        filterData.endDate = weekEnd;
        break;
      case "month":
        filterData.month = selectedMonth;
        filterData.year = selectedYear;
        break;
      case "year":
        filterData.year = selectedYear;
        break;
      case "all":
        // No additional data needed
        break;
    }

    onApply(filterData);
    onClose();
  };

  const getFilterDescription = () => {
    switch (filterType) {
      case "day":
        return `Showing transactions for ${selectedDate.toLocaleDateString()}`;
      case "range":
        return `From ${selectedDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}`;
      case "week":
        const weekStart = new Date(selectedDate);
        const day = weekStart.getDay();
        const diff = weekStart.getDate() - day;
        weekStart.setDate(diff);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        return `Week: ${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`;
      case "month":
        return `Showing ${months[selectedMonth]} ${selectedYear}`;
      case "year":
        return `Showing year ${selectedYear}`;
      case "all":
        return "Showing all transactions";
      default:
        return "";
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-black/60" edges={["bottom"]}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-[32px] max-h-[80%]">
            {/* Header */}
            <View className="p-6 border-b border-gray-100">
              <View className="flex-row justify-between items-center">
                <View>
                  <Text className="text-2xl font-bold text-gray-900">
                    Filter Transactions
                  </Text>
                  <Text className="text-sm text-gray-500 mt-1">
                    {getFilterDescription()}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
                >
                  <Ionicons name="close" size={24} color="#374151" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView className="p-6" showsVerticalScrollIndicator={false}>
              {/* Filter Type Selection */}
              <View className="mb-6">
                <Text className="text-sm font-semibold text-gray-700 mb-3">
                  Filter Period
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {filterOptions.map((option) => (
                    <TouchableOpacity
                      key={option.id}
                      onPress={() => setFilterType(option.id)}
                      className={`px-4 py-3 rounded-xl flex-row items-center ${
                        filterType === option.id
                          ? "bg-blue-500"
                          : "bg-gray-100 border border-gray-200"
                      }`}
                    >
                      <Ionicons
                        name={option.icon}
                        size={18}
                        color={filterType === option.id ? "#FFFFFF" : "#6B7280"}
                      />
                      <Text
                        className={`ml-2 font-medium ${
                          filterType === option.id
                            ? "text-white"
                            : "text-gray-700"
                        }`}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Single Day Selection */}
              {filterType === "day" && (
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-3">
                    Select Date
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(true)}
                    className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center justify-between"
                  >
                    <View className="flex-row items-center">
                      <Ionicons name="calendar" size={20} color="#6B7280" />
                      <Text className="ml-3 text-gray-900 font-medium">
                        {selectedDate.toLocaleDateString("en-US", {
                          weekday: "short",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={20} color="#6B7280" />
                  </TouchableOpacity>

                  {showDatePicker && (
                    <DateTimePicker
                      value={selectedDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={(event, selected) => {
                        setShowDatePicker(Platform.OS === "ios");
                        if (selected) {
                          setSelectedDate(selected);
                        }
                      }}
                    />
                  )}
                </View>
              )}

              {/* Date Range Selection */}
              {filterType === "range" && (
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-3">
                    Select Date Range
                  </Text>

                  {/* Start Date */}
                  <View className="mb-3">
                    <Text className="text-xs text-gray-600 mb-2">
                      Start Date
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowDatePicker(true)}
                      className="bg-gray-50 rounded-xl px-4 py-3 flex-row items-center justify-between"
                    >
                      <View className="flex-row items-center">
                        <Ionicons
                          name="calendar-outline"
                          size={18}
                          color="#6B7280"
                        />
                        <Text className="ml-3 text-gray-900 font-medium">
                          {selectedDate.toLocaleDateString()}
                        </Text>
                      </View>
                      <Ionicons name="chevron-down" size={18} color="#6B7280" />
                    </TouchableOpacity>
                  </View>

                  {/* End Date */}
                  <View>
                    <Text className="text-xs text-gray-600 mb-2">End Date</Text>
                    <TouchableOpacity
                      onPress={() => setShowEndDatePicker(true)}
                      className="bg-gray-50 rounded-xl px-4 py-3 flex-row items-center justify-between"
                    >
                      <View className="flex-row items-center">
                        <Ionicons name="calendar" size={18} color="#6B7280" />
                        <Text className="ml-3 text-gray-900 font-medium">
                          {endDate.toLocaleDateString()}
                        </Text>
                      </View>
                      <Ionicons name="chevron-down" size={18} color="#6B7280" />
                    </TouchableOpacity>
                  </View>

                  {/* Date Range Summary */}
                  <View className="mt-3 bg-blue-50 rounded-xl p-3">
                    <Text className="text-blue-700 text-sm">
                      {Math.ceil(
                        (endDate - selectedDate) / (1000 * 60 * 60 * 24)
                      ) + 1}{" "}
                      days selected
                    </Text>
                  </View>

                  {showDatePicker && (
                    <DateTimePicker
                      value={selectedDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      maximumDate={endDate}
                      onChange={(event, selected) => {
                        setShowDatePicker(Platform.OS === "ios");
                        if (selected) {
                          setSelectedDate(selected);
                        }
                      }}
                    />
                  )}

                  {showEndDatePicker && (
                    <DateTimePicker
                      value={endDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      minimumDate={selectedDate}
                      onChange={(event, selected) => {
                        setShowEndDatePicker(Platform.OS === "ios");
                        if (selected) {
                          setEndDate(selected);
                        }
                      }}
                    />
                  )}
                </View>
              )}

              {/* Week Selection */}
              {filterType === "week" && (
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-3">
                    Select Week
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(true)}
                    className="bg-gray-50 rounded-2xl px-4 py-4"
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center">
                        <Ionicons name="calendar" size={20} color="#6B7280" />
                        <Text className="ml-3 text-gray-900 font-medium">
                          Select any day in the week
                        </Text>
                      </View>
                      <Ionicons name="chevron-down" size={20} color="#6B7280" />
                    </View>

                    {/* Show week range */}
                    <View className="bg-blue-50 rounded-xl p-3 mt-2">
                      <Text className="text-blue-700 text-sm font-medium">
                        {(() => {
                          const weekStart = new Date(selectedDate);
                          const day = weekStart.getDay();
                          const diff = weekStart.getDate() - day;
                          weekStart.setDate(diff);
                          const weekEnd = new Date(weekStart);
                          weekEnd.setDate(weekStart.getDate() + 6);
                          return `${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`;
                        })()}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {showDatePicker && (
                    <DateTimePicker
                      value={selectedDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={(event, selected) => {
                        setShowDatePicker(Platform.OS === "ios");
                        if (selected) {
                          setSelectedDate(selected);
                        }
                      }}
                    />
                  )}
                </View>
              )}

              {/* Month Selection */}
              {filterType === "month" && (
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-3">
                    Select Month & Year
                  </Text>

                  <View className="flex-row gap-3">
                    {/* Month Dropdown */}
                    <View className="flex-1">
                      <Text className="text-xs text-gray-600 mb-2">Month</Text>
                      <ScrollView
                        className="bg-gray-50 rounded-xl max-h-48"
                        nestedScrollEnabled
                      >
                        {months.map((month, index) => (
                          <TouchableOpacity
                            key={month}
                            onPress={() => setSelectedMonth(index)}
                            className={`px-4 py-3 ${
                              selectedMonth === index ? "bg-blue-100" : ""
                            } ${index < months.length - 1 ? "border-b border-gray-200" : ""}`}
                          >
                            <Text
                              className={`${
                                selectedMonth === index
                                  ? "text-blue-600 font-semibold"
                                  : "text-gray-700"
                              }`}
                            >
                              {month}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>

                    {/* Year Dropdown */}
                    <View className="flex-1">
                      <Text className="text-xs text-gray-600 mb-2">Year</Text>
                      <ScrollView
                        className="bg-gray-50 rounded-xl max-h-48"
                        nestedScrollEnabled
                      >
                        {years.map((year) => (
                          <TouchableOpacity
                            key={year}
                            onPress={() => setSelectedYear(year)}
                            className={`px-4 py-3 ${
                              selectedYear === year ? "bg-blue-100" : ""
                            } border-b border-gray-200`}
                          >
                            <Text
                              className={`${
                                selectedYear === year
                                  ? "text-blue-600 font-semibold"
                                  : "text-gray-700"
                              }`}
                            >
                              {year}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  </View>

                  <View className="mt-3 bg-blue-50 rounded-xl p-3">
                    <Text className="text-blue-700 font-medium">
                      Selected: {months[selectedMonth]} {selectedYear}
                    </Text>
                  </View>
                </View>
              )}

              {/* Year Selection */}
              {filterType === "year" && (
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-3">
                    Select Year
                  </Text>

                  <ScrollView
                    className="bg-gray-50 rounded-xl max-h-64"
                    nestedScrollEnabled
                  >
                    {years.map((year, index) => (
                      <TouchableOpacity
                        key={year}
                        onPress={() => setSelectedYear(year)}
                        className={`px-4 py-4 flex-row items-center justify-between ${
                          selectedYear === year ? "bg-blue-100" : ""
                        } ${index < years.length - 1 ? "border-b border-gray-200" : ""}`}
                      >
                        <Text
                          className={`text-base ${
                            selectedYear === year
                              ? "text-blue-600 font-semibold"
                              : "text-gray-700"
                          }`}
                        >
                          {year}
                        </Text>
                        {selectedYear === year && (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color="#3B82F6"
                          />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <View className="mt-3 bg-blue-50 rounded-xl p-3">
                    <Text className="text-blue-700 font-medium">
                      Selected Year: {selectedYear}
                    </Text>
                  </View>
                </View>
              )}

              {/* Summary Info */}
              <View className="bg-blue-50 rounded-2xl p-4 mb-6">
                <View className="flex-row items-center mb-2">
                  <Ionicons
                    name="information-circle"
                    size={20}
                    color="#3B82F6"
                  />
                  <Text className="ml-2 text-blue-900 font-semibold">
                    Filter Information
                  </Text>
                </View>
                <Text className="text-blue-700 text-sm">
                  {filterType === "day" &&
                    "View all transactions for a specific day"}
                  {filterType === "range" &&
                    "View all transactions within a custom date range"}
                  {filterType === "week" &&
                    "View all transactions within a 7-day week period"}
                  {filterType === "month" &&
                    "View all transactions for a specific month and year"}
                  {filterType === "year" &&
                    "View all transactions for a specific year"}
                  {filterType === "all" &&
                    "View all transactions without date filtering"}
                </Text>
              </View>

              {/* Quick Presets */}
              {(filterType === "day" || filterType === "range") && (
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-3">
                    Quick Presets
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedDate(new Date());
                        if (filterType === "range") {
                          setEndDate(new Date());
                        }
                      }}
                      className="px-4 py-2 bg-gray-100 rounded-xl"
                    >
                      <Text className="text-gray-700 font-medium">Today</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        const yesterday = new Date();
                        yesterday.setDate(yesterday.getDate() - 1);
                        setSelectedDate(yesterday);
                        if (filterType === "range") {
                          setEndDate(new Date());
                        }
                      }}
                      className="px-4 py-2 bg-gray-100 rounded-xl"
                    >
                      <Text className="text-gray-700 font-medium">
                        Yesterday
                      </Text>
                    </TouchableOpacity>

                    {filterType === "range" && (
                      <>
                        <TouchableOpacity
                          onPress={() => {
                            const last7Days = new Date();
                            last7Days.setDate(last7Days.getDate() - 6);
                            setSelectedDate(last7Days);
                            setEndDate(new Date());
                          }}
                          className="px-4 py-2 bg-gray-100 rounded-xl"
                        >
                          <Text className="text-gray-700 font-medium">
                            Last 7 Days
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => {
                            const last30Days = new Date();
                            last30Days.setDate(last30Days.getDate() - 29);
                            setSelectedDate(last30Days);
                            setEndDate(new Date());
                          }}
                          className="px-4 py-2 bg-gray-100 rounded-xl"
                        >
                          <Text className="text-gray-700 font-medium">
                            Last 30 Days
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => {
                            const thisMonthStart = new Date();
                            thisMonthStart.setDate(1);
                            setSelectedDate(thisMonthStart);
                            setEndDate(new Date());
                          }}
                          className="px-4 py-2 bg-gray-100 rounded-xl"
                        >
                          <Text className="text-gray-700 font-medium">
                            This Month
                          </Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              )}

              {/* Action Buttons */}
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={() => {
                    setFilterType("day");
                    setSelectedDate(new Date());
                    setEndDate(new Date());
                    setSelectedMonth(new Date().getMonth());
                    setSelectedYear(new Date().getFullYear());
                  }}
                  className="flex-1 bg-gray-100 py-4 rounded-2xl"
                >
                  <Text className="text-center text-gray-700 font-bold">
                    Reset
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleApply}
                  className="flex-1 bg-blue-500 py-4 rounded-2xl"
                >
                  <Text className="text-center text-white font-bold">
                    Apply Filter
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
