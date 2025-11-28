import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRealm } from "@realm/react";
import { LinearGradient } from "expo-linear-gradient";
import Realm from "realm"; // Add this import

export default function AddTransactionModal({ visible, onClose, onSuccess }) {
  const realm = useRealm();
  const [transactionType, setTransactionType] = useState("debit"); // debit or kredit
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const categories = {
    debit: [
      { id: "sales", label: "Sales", icon: "cart", color: "#16A34A" },
      { id: "service", label: "Service", icon: "construct", color: "#3B82F6" },
      {
        id: "investment",
        label: "Investment",
        icon: "trending-up",
        color: "#8B5CF6",
      },
      {
        id: "other_income",
        label: "Other Income",
        icon: "cash",
        color: "#06B6D4",
      },
    ],
    kredit: [
      { id: "purchase", label: "Purchase", icon: "basket", color: "#EF4444" },
      { id: "salary", label: "Salary", icon: "people", color: "#F59E0B" },
      { id: "rent", label: "Rent", icon: "home", color: "#EC4899" },
      { id: "utilities", label: "Utilities", icon: "bulb", color: "#6366F1" },
      {
        id: "other_expense",
        label: "Other",
        icon: "ellipsis-horizontal",
        color: "#64748B",
      },
    ],
  };

  const handleSave = () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    try {
      realm.write(() => {
        realm.create("Accounting", {
          _id: new Realm.BSON.ObjectId(), // Use Realm.BSON.ObjectId
          type: transactionType === "debit" ? "income" : "expense",
          category,
          amount: parseFloat(amount),
          description: description || `${transactionType} transaction`,
          date: date,
          createdAt: new Date(),
        });
      });

      Alert.alert("Success", "Transaction added successfully!", [
        {
          text: "OK",
          onPress: () => {
            resetForm();
            onSuccess && onSuccess();
            onClose();
          },
        },
      ]);
    } catch (error) {
      Alert.alert("Error", "Failed to add transaction");
      console.error(error);
    }
  };

  const resetForm = () => {
    setAmount("");
    setDescription("");
    setCategory("general");
    setDate(new Date());
    setTransactionType("debit");
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <SafeAreaView className="flex-1" edges={["bottom"]}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-[32px] max-h-[90%]">
            {/* Header */}
            <View className="p-6 border-b border-gray-100">
              <View className="flex-row justify-between items-center">
                <View>
                  <Text className="text-2xl font-bold text-gray-900">
                    Add Transaction
                  </Text>
                  <Text className="text-sm text-gray-500 mt-1">
                    Record your debit or credit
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

            <ScrollView
              className="px-6 py-4"
              showsVerticalScrollIndicator={false}
            >
              {/* Transaction Type Toggle */}
              <View className="mb-6">
                <Text className="text-sm font-semibold text-gray-700 mb-3">
                  Transaction Type
                </Text>
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={() => setTransactionType("debit")}
                    className="flex-1"
                  >
                    <LinearGradient
                      colors={
                        transactionType === "debit"
                          ? ["#16A34A", "#15803D"]
                          : ["#F3F4F6", "#F3F4F6"]
                      }
                      className="py-4 px-4 rounded-2xl"
                    >
                      <View className="flex-row items-center justify-center">
                        <Ionicons
                          name="arrow-down-circle"
                          size={24}
                          color={
                            transactionType === "debit" ? "#FFFFFF" : "#6B7280"
                          }
                        />
                        <Text
                          className={`ml-2 font-bold ${
                            transactionType === "debit"
                              ? "text-white"
                              : "text-gray-600"
                          }`}
                        >
                          Debit (Income)
                        </Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setTransactionType("kredit")}
                    className="flex-1"
                  >
                    <LinearGradient
                      colors={
                        transactionType === "kredit"
                          ? ["#EF4444", "#DC2626"]
                          : ["#F3F4F6", "#F3F4F6"]
                      }
                      className="py-4 px-4 rounded-2xl"
                    >
                      <View className="flex-row items-center justify-center">
                        <Ionicons
                          name="arrow-up-circle"
                          size={24}
                          color={
                            transactionType === "kredit" ? "#FFFFFF" : "#6B7280"
                          }
                        />
                        <Text
                          className={`ml-2 font-bold ${
                            transactionType === "kredit"
                              ? "text-white"
                              : "text-gray-600"
                          }`}
                        >
                          Credit (Expense)
                        </Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Amount Input */}
              <View className="mb-6">
                <Text className="text-sm font-semibold text-gray-700 mb-3">
                  Amount
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-3 flex-row items-center">
                  <Text className="text-gray-600 font-semibold mr-2">Rp</Text>
                  <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0"
                    keyboardType="numeric"
                    className="flex-1 text-lg font-bold text-gray-900"
                  />
                </View>
              </View>

              {/* Category Selection */}
              <View className="mb-6">
                <Text className="text-sm font-semibold text-gray-700 mb-3">
                  Category
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {categories[transactionType].map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setCategory(cat.id)}
                      className={`px-4 py-3 rounded-xl flex-row items-center ${
                        category === cat.id
                          ? "bg-blue-500"
                          : "bg-gray-100 border border-gray-200"
                      }`}
                    >
                      <Ionicons
                        name={cat.icon}
                        size={16}
                        color={category === cat.id ? "#FFFFFF" : cat.color}
                      />
                      <Text
                        className={`ml-2 font-medium ${
                          category === cat.id ? "text-white" : "text-gray-700"
                        }`}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Date Selection */}
              <View className="mb-6">
                <Text className="text-sm font-semibold text-gray-700 mb-3">
                  Transaction Date
                </Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center">
                    <Ionicons name="calendar" size={20} color="#6B7280" />
                    <Text className="ml-3 text-gray-900 font-medium">
                      {date.toLocaleDateString("en-US", {
                        weekday: "short",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(Platform.OS === "ios");
                    if (selectedDate) {
                      setDate(selectedDate);
                    }
                  }}
                />
              )}

              {/* Description */}
              <View className="mb-8">
                <Text className="text-sm font-semibold text-gray-700 mb-3">
                  Description (Optional)
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add notes about this transaction..."
                  multiline
                  numberOfLines={3}
                  className="bg-gray-50 rounded-2xl px-4 py-3 text-gray-900"
                  textAlignVertical="top"
                />
              </View>

              {/* Action Buttons */}
              <View className="flex-row gap-3 mb-6">
                <TouchableOpacity
                  onPress={onClose}
                  className="flex-1 bg-gray-100 py-4 rounded-2xl"
                >
                  <Text className="text-center text-gray-700 font-bold">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  className="flex-1 overflow-hidden rounded-2xl"
                >
                  <LinearGradient
                    colors={["#3B82F6", "#2563EB"]}
                    className="py-4"
                  >
                    <Text className="text-center text-white font-bold">
                      Save Transaction
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
