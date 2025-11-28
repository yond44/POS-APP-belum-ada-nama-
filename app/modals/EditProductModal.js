import React from "react";
import { View, Text, TouchableOpacity, TextInput, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

const EditProductModal = ({
  visible,
  onClose,
  onUpdate,
  productName,
  setProductName,
  price,
  setPrice,
  stock,
  setStock,
}) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-black/60" edges={["bottom"]}>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-white rounded-t-[32px] p-6 pb-10 shadow-2xl">
            {/* Modal Handle */}
            <View className="w-12 h-1 bg-gray-300 rounded-full self-center mb-6" />

            {/* Modal Header */}
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-2xl font-bold text-gray-900">
                  Edit Product
                </Text>
                <Text className="text-sm text-gray-500 mt-1">
                  Update product information
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Edit Form with Modern Input Design */}
            <View>
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  PRODUCT NAME
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                  <Ionicons name="cube-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    placeholder="Product Name"
                    value={productName}
                    onChangeText={setProductName}
                    className="flex-1 ml-3 text-gray-900 text-base"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              <View className="flex-row gap-3 mb-5">
                <View className="flex-1">
                  <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                    PRICE (RP)
                  </Text>
                  <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                    <Ionicons name="cash-outline" size={20} color="#9CA3AF" />
                    <TextInput
                      placeholder="0"
                      value={price}
                      onChangeText={setPrice}
                      keyboardType="decimal-pad"
                      className="flex-1 ml-3 text-gray-900 text-base"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                </View>

                <View className="flex-1">
                  <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                    STOCK QTY
                  </Text>
                  <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                    <Ionicons name="layers-outline" size={20} color="#9CA3AF" />
                    <TextInput
                      placeholder="0"
                      value={stock}
                      onChangeText={setStock}
                      keyboardType="number-pad"
                      className="flex-1 ml-3 text-gray-900 text-base"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                </View>
              </View>

              {/* Modal Buttons - Modern Style */}
              <View className="flex-row gap-3 mt-2">
                <TouchableOpacity
                  onPress={onClose}
                  className="flex-1 bg-gray-100 py-4 rounded-2xl"
                >
                  <Text className="text-gray-700 font-semibold text-center text-base">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={onUpdate}
                  className="flex-1 py-4 rounded-2xl overflow-hidden"
                >
                  <LinearGradient
                    colors={["#3B82F6", "#2563EB"]}
                    className="absolute inset-0"
                  />
                  <Text className="text-white font-semibold text-center text-base">
                    Save Changes
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default EditProductModal;
