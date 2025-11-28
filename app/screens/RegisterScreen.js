import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRealm } from "@realm/react";
import Realm from "realm";
import { AuthContext } from "../context/AuthContext";

export default function RegisterScreen({ navigation }) {
  const { register } = useContext(AuthContext);
  const realm = useRealm();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const { fullName, email, password, confirmPassword } = formData;

    if (!fullName || !email || !password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      await register(fullName, email, password, realm);
    } catch (error) {
      Alert.alert("Registration Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <LinearGradient
            colors={["#3B82F6", "#2563EB"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="px-6 pt-8 pb-16 rounded-b-[40px]"
          >
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center mb-4"
            >
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <View className="items-center">
              <View className="w-20 h-20 bg-white/20 rounded-3xl items-center justify-center mb-4">
                <Ionicons name="person-add" size={40} color="#FFFFFF" />
              </View>
              <Text className="text-white text-3xl font-bold">
                Create Account
              </Text>
              <Text className="text-white/80 text-base mt-2">
                Join us to manage your business
              </Text>
            </View>
          </LinearGradient>

          <View className="flex-1 px-6 pt-6 pb-8">
            <View className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  FULL NAME
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                  <Ionicons name="person-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChangeText={(text) =>
                      setFormData({ ...formData, fullName: text })
                    }
                    className="flex-1 ml-3 text-gray-900 text-base"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  EMAIL ADDRESS
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                  <Ionicons name="mail-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    placeholder="Enter your email"
                    value={formData.email}
                    onChangeText={(text) =>
                      setFormData({ ...formData, email: text })
                    }
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="flex-1 ml-3 text-gray-900 text-base"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  PASSWORD
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color="#9CA3AF"
                  />
                  <TextInput
                    placeholder="Create a password"
                    value={formData.password}
                    onChangeText={(text) =>
                      setFormData({ ...formData, password: text })
                    }
                    secureTextEntry={!showPassword}
                    className="flex-1 ml-3 text-gray-900 text-base"
                    placeholderTextColor="#9CA3AF"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    className="p-1"
                  >
                    <Ionicons
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>
                <Text className="text-gray-500 text-xs mt-1 ml-1">
                  Must be at least 6 characters
                </Text>
              </View>

              <View className="mb-6">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  CONFIRM PASSWORD
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color="#9CA3AF"
                  />
                  <TextInput
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChangeText={(text) =>
                      setFormData({ ...formData, confirmPassword: text })
                    }
                    secureTextEntry={!showConfirmPassword}
                    className="flex-1 ml-3 text-gray-900 text-base"
                    placeholderTextColor="#9CA3AF"
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="p-1"
                  >
                    <Ionicons
                      name={
                        showConfirmPassword ? "eye-outline" : "eye-off-outline"
                      }
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="mb-6">
                <Text className="text-gray-600 text-xs text-center">
                  By creating an account, you agree to our{" "}
                  <Text className="text-blue-600 font-semibold">
                    Terms of Service
                  </Text>{" "}
                  and{" "}
                  <Text className="text-blue-600 font-semibold">
                    Privacy Policy
                  </Text>
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleRegister}
                disabled={loading}
                className="overflow-hidden rounded-2xl mb-4"
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={["#3B82F6", "#2563EB"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="py-4 px-6"
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-white font-semibold text-center text-base">
                      Create Account
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View className="flex-row justify-center items-center">
                <Text className="text-gray-600 text-sm">
                  Already have an account?
                </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate("Login")}
                  className="ml-1"
                >
                  <Text className="text-blue-600 text-sm font-semibold">
                    Sign In
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
