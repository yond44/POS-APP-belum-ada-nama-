import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import StatsHeader from "../components/StatHeader";

const UNIT_OPTIONS = [
  { label: "Pieces", value: "pcs", icon: "cube-outline" },
  { label: "Kilogram", value: "kg", icon: "scale-outline" },
  { label: "Gram", value: "g", icon: "scale-outline" },
  { label: "Liter", value: "L", icon: "water-outline" },
  { label: "Milliliter", value: "ml", icon: "water-outline" },
  { label: "Box", value: "box", icon: "cube-outline" },
  { label: "Pack", value: "pack", icon: "albums-outline" },
  { label: "Dozen", value: "dozen", icon: "grid-outline" },
  { label: "Meter", value: "m", icon: "resize-outline" },
  { label: "Unit", value: "unit", icon: "ellipse-outline" },
];

const AddProductModal = ({
  visible,
  onClose,
  onAdd,
  productName,
  setProductName,
  price,
  setPrice,
  stock,
  setStock,
}) => {
  const [selectedUnit, setSelectedUnit] = useState("pcs");
  const [showUnitPicker, setShowUnitPicker] = useState(false);

  const handleAdd = () => {
    onAdd(selectedUnit);
  };

  const handleClose = () => {
    setSelectedUnit("pcs");
    setShowUnitPicker(false);
    Keyboard.dismiss();
    onClose();
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={handleClose}
      statusBarTranslucent={true}
    >
      <SafeAreaView className="flex-1 bg-black/60" edges={["bottom"]}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="flex-1">
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              className="flex-1 justify-end"
            >
              <TouchableWithoutFeedback
                onPress={() => setShowUnitPicker(false)}
              >
                <View className="bg-white rounded-t-[32px] shadow-2xl max-h-[90%]">
                  {/* Modal Handle */}
                  <TouchableOpacity
                    onPress={handleClose}
                    className="py-3 items-center"
                  >
                    <View className="w-12 h-1 bg-gray-300 rounded-full" />
                  </TouchableOpacity>

                  {/* Modal Header */}
                  <View className="px-6 pb-4">
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="text-2xl font-bold text-gray-900">
                          Add Product
                        </Text>
                        <Text className="text-sm text-gray-500 mt-1">
                          Fill in the product details
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={handleClose}
                        className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
                      >
                        <Ionicons name="close" size={20} color="#6B7280" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    className="px-6"
                    keyboardShouldPersistTaps="handled"
                  >
                    <View className="pb-6">
                      {/* Product Name Input */}
                      <View className="mb-5">
                        <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                          PRODUCT NAME
                        </Text>
                        <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                          <Ionicons
                            name="cube-outline"
                            size={20}
                            color="#9CA3AF"
                          />
                          <TextInput
                            placeholder="Enter product name"
                            value={productName}
                            onChangeText={setProductName}
                            className="flex-1 ml-3 text-gray-900 text-base"
                            placeholderTextColor="#9CA3AF"
                            onFocus={() => setShowUnitPicker(false)}
                          />
                        </View>
                      </View>

                      {/* Price and Stock Inputs */}
                      <View className="flex-row gap-3 mb-5">
                        <View className="flex-1">
                          <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                            PRICE (RP)
                          </Text>
                          <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                            <Ionicons
                              name="cash-outline"
                              size={20}
                              color="#9CA3AF"
                            />
                            <TextInput
                              placeholder="0"
                              value={price}
                              onChangeText={setPrice}
                              keyboardType="decimal-pad"
                              className="flex-1 ml-3 text-gray-900 text-base"
                              placeholderTextColor="#9CA3AF"
                              onFocus={() => setShowUnitPicker(false)}
                            />
                          </View>
                        </View>

                        <View className="flex-1">
                          <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                            STOCK QTY
                          </Text>
                          <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                            <Ionicons
                              name="layers-outline"
                              size={20}
                              color="#9CA3AF"
                            />
                            <TextInput
                              placeholder="0"
                              value={stock}
                              onChangeText={setStock}
                              keyboardType="decimal-pad"
                              className="flex-1 ml-3 text-gray-900 text-base"
                              placeholderTextColor="#9CA3AF"
                              onFocus={() => setShowUnitPicker(false)}
                            />
                          </View>
                        </View>
                      </View>

                      {/* Unit Selection */}
                      <View className="mb-5">
                        <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                          UNIT TYPE
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            Keyboard.dismiss();
                            setShowUnitPicker(!showUnitPicker);
                          }}
                          className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center justify-between border border-gray-100"
                        >
                          <View className="flex-row items-center">
                            <Ionicons
                              name="options-outline"
                              size={20}
                              color="#9CA3AF"
                            />
                            <Text className="ml-3 text-gray-900 text-base">
                              {UNIT_OPTIONS.find(
                                (u) => u.value === selectedUnit
                              )?.label || "Select Unit"}
                            </Text>
                          </View>
                          <Ionicons
                            name={
                              showUnitPicker ? "chevron-up" : "chevron-down"
                            }
                            size={20}
                            color="#9CA3AF"
                          />
                        </TouchableOpacity>

                        {/* Unit Picker Dropdown */}
                        {showUnitPicker && (
                          <View className="mt-2 bg-white rounded-2xl border border-gray-200 overflow-hidden">
                            <ScrollView
                              className="max-h-48"
                              showsVerticalScrollIndicator={false}
                              nestedScrollEnabled={true}
                            >
                              {UNIT_OPTIONS.map((unit, index) => (
                                <TouchableOpacity
                                  key={unit.value}
                                  onPress={() => {
                                    setSelectedUnit(unit.value);
                                    setShowUnitPicker(false);
                                  }}
                                  className={`px-4 py-3 flex-row items-center justify-between 
                                    ${index < UNIT_OPTIONS.length - 1 ? "border-b border-gray-100" : ""}
                                    ${selectedUnit === unit.value ? "bg-blue-50" : ""}`}
                                >
                                  <View className="flex-row items-center">
                                    <Ionicons
                                      name={unit.icon}
                                      size={18}
                                      color={
                                        selectedUnit === unit.value
                                          ? "#3B82F6"
                                          : "#6B7280"
                                      }
                                    />
                                    <Text
                                      className={`ml-3 ${selectedUnit === unit.value ? "text-blue-600 font-semibold" : "text-gray-700"}`}
                                    >
                                      {unit.label}
                                    </Text>
                                  </View>
                                  {selectedUnit === unit.value && (
                                    <Ionicons
                                      name="checkmark-circle"
                                      size={18}
                                      color="#3B82F6"
                                    />
                                  )}
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>
                        )}
                      </View>

                      {/* Modal Buttons */}
                      <View className="flex-row gap-3 mt-2">
                        <TouchableOpacity
                          onPress={handleClose}
                          className="flex-1 bg-gray-100 py-4 rounded-2xl"
                        >
                          <Text className="text-gray-700 font-semibold text-center text-base">
                            Cancel
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={handleAdd}
                          className="flex-1 rounded-2xl overflow-hidden"
                        >
                          <LinearGradient
                            colors={["#3B82F6", "#2563EB"]}
                            className="py-4"
                          >
                            <Text className="text-white font-semibold text-center text-base">
                              Add Product
                            </Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </ScrollView>
                </View>
              </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </SafeAreaView>
    </Modal>
  );
};

export default AddProductModal;
