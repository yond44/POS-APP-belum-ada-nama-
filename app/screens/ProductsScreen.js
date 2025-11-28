import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  FlatList,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useRealm } from "@realm/react";
import Realm from "realm";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AddProductModal from "../modals/AddProductModal";
import EditProductModal from "../modals/EditProductModal";

export default function ProductsScreen() {
  const realm = useRealm();
  const products = useQuery("Product");

  // Add Product States
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  // Edit Product States
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editProductName, setEditProductName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Calculate pagination data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return products.slice(startIndex, endIndex);
  }, [products, currentPage]);

  const totalPages = Math.ceil(products.length / itemsPerPage);

  // Pagination handlers
  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // Reset to first page when products change
  useEffect(() => {
    setCurrentPage(1);
  }, [products.length]);

  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock < 10).length;

  const addProduct = (unit) => {
    if (!productName || !price || !stock) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    try {
      realm.write(() => {
        realm.create("Product", {
          _id: new Realm.BSON.ObjectId(),
          name: productName,
          price: parseFloat(price),
          stock: parseInt(stock),
          unit: unit || "pcs",
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });

      setProductName("");
      setPrice("");
      setStock("");
      setAddModalVisible(false);
      Alert.alert("Success", "Product added successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to add product: " + error.message);
    }
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setEditProductName(product.name);
    setEditPrice(product.price.toString());
    setEditStock(product.stock.toString());
    setEditModalVisible(true);
  };

  const updateProduct = () => {
    if (!editProductName || !editPrice || !editStock) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    try {
      realm.write(() => {
        if (editingProduct) {
          editingProduct.name = editProductName;
          editingProduct.price = parseFloat(editPrice);
          editingProduct.stock = parseInt(editStock);
          editingProduct.updatedAt = new Date();
        }
      });

      setEditModalVisible(false);
      setEditingProduct(null);
      Alert.alert("Success", "Product updated successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to update product: " + error.message);
    }
  };

  const deleteProduct = (id) => {
    Alert.alert(
      "Delete Product",
      "Are you sure you want to delete this product?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          onPress: () => {
            try {
              realm.write(() => {
                const productToDelete = realm.objectForPrimaryKey(
                  "Product",
                  id
                );
                if (productToDelete) {
                  realm.delete(productToDelete);
                }
              });
              Alert.alert("Success", "Product deleted successfully!");
            } catch (error) {
              Alert.alert(
                "Error",
                "Failed to delete product: " + error.message
              );
            }
          },
          style: "destructive",
        },
      ]
    );
  };

  const renderProduct = ({ item }) => {
    const isLowStock = item.stock < 10;
    const totalPrice = item.price * item.stock;

    return (
      <TouchableOpacity
        activeOpacity={0.95}
        className="mb-4 mx-5"
        onPress={() => openEditModal(item)}
      >
        <View className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
          {/* Product Header */}
          <View className="flex-row justify-between items-start mb-4">
            <View className="flex-1">
              <View className="flex-row items-center gap-2 mb-1">
                <Text className="font-bold text-gray-900 text-lg">
                  {item.name}
                </Text>
                {isLowStock && (
                  <View className="bg-red-500/10 px-3 py-1 rounded-full">
                    <Text className="text-red-600 text-xs font-semibold">
                      Low Stock
                    </Text>
                  </View>
                )}
              </View>
              <Text className="text-gray-400 text-xs">
                Added{" "}
                {new Date(item.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            </View>

            <View className="flex-row gap-1">
              <TouchableOpacity
                onPress={() => openEditModal(item)}
                className="w-9 h-9 bg-blue-50 rounded-xl items-center justify-center"
              >
                <Ionicons name="create-outline" size={18} color="#3B82F6" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => deleteProduct(item._id)}
                className="w-9 h-9 bg-red-50 rounded-xl items-center justify-center"
              >
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Stats Grid - Modern Card Style */}
          <View className="flex-row gap-3">
            <View className="flex-1 bg-gray-50 p-3 rounded-2xl">
              <Text className="text-gray-500 text-xs mb-1">Price</Text>
              <Text className="text-gray-900 font-bold text-base">
                Rp {item.price.toLocaleString("id-ID")}
              </Text>
            </View>

            <View className="flex-1 bg-gray-50 p-3 rounded-2xl">
              <Text className="text-gray-500 text-xs mb-1">Stock</Text>
              <Text
                className={`font-bold text-base ${isLowStock ? "text-red-600" : "text-gray-900"}`}
              >
                {item.stock} {item.unit || "pcs"}
              </Text>
            </View>

            <View className="flex-1 bg-blue-50 p-3 rounded-2xl">
              <Text className="text-blue-600 text-xs mb-1">Value</Text>
              <Text className="text-blue-700 font-bold text-base">
                Rp {totalPrice.toLocaleString("id-ID")}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const ListHeaderComponent = () => (
    <>
      {/* Modern Header with Gradient */}
      <LinearGradient
        colors={["#3B82F6", "#2563EB"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="px-6 pt-4 pb-8 rounded-b-[32px]"
      >
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-white/80 text-sm font-medium">
              Inventory Management
            </Text>
            <Text className="text-white text-3xl font-bold mt-1">Products</Text>
          </View>
          <TouchableOpacity
            onPress={() => setAddModalVisible(true)}
            className="w-12 h-12 bg-white/20 rounded-2xl items-center justify-center"
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Modern Stats Cards */}
        <View className="flex-row gap-3">
          <View className="flex-1 bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-white/70 text-xs font-medium">
                  Products
                </Text>
                <Text className="text-white text-2xl font-bold mt-1">
                  {totalProducts}
                </Text>
              </View>
              <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center">
                <Ionicons name="cube" size={20} color="#FFFFFF" />
              </View>
            </View>
          </View>

          <View className="flex-1 bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-white/70 text-xs font-medium">
                  Total Value
                </Text>
                <Text className="text-white text-lg font-bold mt-1">
                  Rp {totalValue.toLocaleString("id-ID")}
                </Text>
              </View>
              <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center">
                <Ionicons name="wallet" size={20} color="#FFFFFF" />
              </View>
            </View>
          </View>

          <View className="flex-1 bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-white/70 text-xs font-medium">
                  Total Stock
                </Text>
                <Text className="text-white text-2xl font-bold mt-1">
                  {totalStock}
                </Text>
              </View>
              <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center">
                <Ionicons name="layers" size={20} color="#FFFFFF" />
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Add Button */}
      <View className="px-5 py-4">
        <TouchableOpacity
          onPress={() => setAddModalVisible(true)}
          activeOpacity={0.9}
          className="overflow-hidden rounded-2xl"
        >
          <LinearGradient
            colors={["#3B82F6", "#2563EB"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            className="flex-row items-center justify-center py-4 px-6"
          >
            <Ionicons name="add-circle" size={20} color="#FFFFFF" />
            <Text className="text-white font-semibold text-base ml-2">
              Add New Product
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Products Section Header */}
      <View className="px-5 pb-3 pt-1">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-gray-900 font-bold text-lg">
              All Products
            </Text>
            <Text className="text-gray-500 text-sm mt-0.5">
              {products.length > 0
                ? `Showing ${(currentPage - 1) * itemsPerPage + 1}-${Math.min(currentPage * itemsPerPage, products.length)} of ${products.length} items`
                : "No items in inventory"}
            </Text>
          </View>
          <View className="flex-row gap-2">
            <TouchableOpacity className="w-9 h-9 bg-white rounded-xl items-center justify-center border border-gray-200">
              <Ionicons name="filter" size={18} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity className="w-9 h-9 bg-white rounded-xl items-center justify-center border border-gray-200">
              <Ionicons name="search" size={18} color="#6B7280" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <View className="px-5 pb-3">
          <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-gray-200">
            <TouchableOpacity
              onPress={goToPreviousPage}
              disabled={currentPage === 1}
              className={`flex-row items-center px-4 py-2 rounded-xl ${
                currentPage === 1 ? "bg-gray-100 opacity-50" : "bg-blue-500"
              }`}
            >
              <Ionicons
                name="chevron-back"
                size={18}
                color={currentPage === 1 ? "#9CA3AF" : "#FFFFFF"}
              />
              <Text
                className={`ml-1 font-semibold ${
                  currentPage === 1 ? "text-gray-400" : "text-white"
                }`}
              >
                Previous
              </Text>
            </TouchableOpacity>

            <View className="flex-row items-center">
              {/* Page indicators */}
              <View className="flex-row items-center gap-2">
                {[...Array(Math.min(totalPages, 5))].map((_, index) => {
                  let pageNumber;
                  if (totalPages <= 5) {
                    pageNumber = index + 1;
                  } else if (currentPage <= 3) {
                    pageNumber = index + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNumber = totalPages - 4 + index;
                  } else {
                    pageNumber = currentPage - 2 + index;
                  }

                  return (
                    <TouchableOpacity
                      key={index}
                      onPress={() => setCurrentPage(pageNumber)}
                      className={`w-8 h-8 rounded-lg items-center justify-center ${
                        currentPage === pageNumber
                          ? "bg-blue-500"
                          : "bg-gray-100"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          currentPage === pageNumber
                            ? "text-white"
                            : "text-gray-600"
                        }`}
                      >
                        {pageNumber}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <>
                    <Text className="text-gray-400 mx-1">...</Text>
                    <TouchableOpacity
                      onPress={() => setCurrentPage(totalPages)}
                      className="w-8 h-8 rounded-lg items-center justify-center bg-gray-100"
                    >
                      <Text className="text-sm font-semibold text-gray-600">
                        {totalPages}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>

            <TouchableOpacity
              onPress={goToNextPage}
              disabled={currentPage === totalPages}
              className={`flex-row items-center px-4 py-2 rounded-xl ${
                currentPage === totalPages
                  ? "bg-gray-100 opacity-50"
                  : "bg-blue-500"
              }`}
            >
              <Text
                className={`mr-1 font-semibold ${
                  currentPage === totalPages ? "text-gray-400" : "text-white"
                }`}
              >
                Next
              </Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={currentPage === totalPages ? "#9CA3AF" : "#FFFFFF"}
              />
            </TouchableOpacity>
          </View>

          {/* Page info */}
          <Text className="text-center text-gray-500 text-sm mt-2">
            Page {currentPage} of {totalPages}
          </Text>
        </View>
      )}
    </>
  );

  const ListFooterComponent = () => (
    <>
      {/* Summary Card - Modern Design */}
      {paginatedData.length > 0 && lowStockCount > 0 && (
        <View className="px-5 pb-6">
          <View className="overflow-hidden rounded-3xl">
            <LinearGradient
              colors={["#DC2626", "#EF4444"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="p-5"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-white/90 text-sm font-medium mb-1">
                    ⚠️ Attention Required
                  </Text>
                  <Text className="text-white text-xl font-bold mb-1">
                    {lowStockCount}{" "}
                    {lowStockCount === 1 ? "product needs" : "products need"}{" "}
                    restocking
                  </Text>
                  <Text className="text-white/70 text-sm">
                    Products with less than 10 items in stock
                  </Text>
                </View>
                <View className="w-14 h-14 bg-white/20 rounded-2xl items-center justify-center">
                  <Ionicons name="alert-circle" size={28} color="#FFFFFF" />
                </View>
              </View>
            </LinearGradient>
          </View>
        </View>
      )}

      {/* Quick Stats Grid */}
      {products.length > 0 && (
        <View className="px-5 pb-20">
          <Text className="text-gray-900 font-bold text-lg mb-3">
            Quick Insights
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-green-50 rounded-xl items-center justify-center">
                  <Ionicons name="trending-up" size={20} color="#16A34A" />
                </View>
                <Text className="text-green-600 text-xs font-semibold">
                  IN STOCK
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {products.filter((p) => p.stock >= 10).length}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                Healthy inventory
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-amber-50 rounded-xl items-center justify-center">
                  <Ionicons name="alert" size={20} color="#F59E0B" />
                </View>
                <Text className="text-amber-600 text-xs font-semibold">
                  LOW STOCK
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {lowStockCount}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                Need restocking
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-blue-50 rounded-xl items-center justify-center">
                  <Ionicons name="calculator" size={20} color="#3B82F6" />
                </View>
                <Text className="text-blue-600 text-xs font-semibold">
                  AVG PRICE
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {products.length > 0
                  ? `Rp ${Math.round(products.reduce((sum, p) => sum + p.price, 0) / products.length).toLocaleString("id-ID")}`
                  : "Rp 0"}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Per product</Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-white p-4 rounded-2xl border border-gray-100">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-10 h-10 bg-purple-50 rounded-xl items-center justify-center">
                  <Ionicons name="stats-chart" size={20} color="#9333EA" />
                </View>
                <Text className="text-purple-600 text-xs font-semibold">
                  AVG STOCK
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-900">
                {products.length > 0
                  ? Math.round(totalStock / products.length)
                  : 0}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                Items per product
              </Text>
            </View>
          </View>
        </View>
      )}
    </>
  );

  const ListEmptyComponent = () => (
    <View className="mx-5 mt-10">
      <View className="bg-white rounded-3xl p-12 items-center border border-gray-100">
        <View className="w-20 h-20 bg-gray-100 rounded-full items-center justify-center mb-4">
          <Ionicons name="cube-outline" size={40} color="#9CA3AF" />
        </View>
        <Text className="text-gray-900 font-bold text-lg mb-2">
          No products yet
        </Text>
        <Text className="text-gray-500 text-sm text-center mb-6">
          Start by adding your first product to manage your inventory
        </Text>
        <TouchableOpacity
          onPress={() => setAddModalVisible(true)}
          className="bg-blue-600 px-6 py-3 rounded-2xl"
        >
          <Text className="text-white font-semibold">Add Product</Text>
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
        data={paginatedData} // Changed from 'products' to 'paginatedData'
        keyExtractor={(item) => item._id.toString()}
        renderItem={renderProduct}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        ListEmptyComponent={ListEmptyComponent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: 80,
        }}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={10}
      />

      {/* Floating Action Button - Modern Style */}
      <View className="absolute bottom-6 right-5">
        <TouchableOpacity
          onPress={() => setAddModalVisible(true)}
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

      {/* Add Product Modal */}
      <AddProductModal
        visible={addModalVisible}
        onClose={() => {
          setAddModalVisible(false);
          setProductName("");
          setPrice("");
          setStock("");
        }}
        onAdd={addProduct}
        productName={productName}
        setProductName={setProductName}
        price={price}
        setPrice={setPrice}
        stock={stock}
        setStock={setStock}
      />

      {/* Edit Product Modal */}
      <EditProductModal
        visible={editModalVisible}
        onClose={() => {
          setEditModalVisible(false);
          setEditingProduct(null);
          setEditProductName("");
          setEditPrice("");
          setEditStock("");
        }}
        onUpdate={updateProduct}
        productName={editProductName}
        setProductName={setEditProductName}
        price={editPrice}
        setPrice={setEditPrice}
        stock={editStock}
        setStock={setEditStock}
      />
    </SafeAreaView>
  );
}
