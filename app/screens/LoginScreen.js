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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRealm } from "@realm/react"; // Add this
import { AuthContext } from "../context/AuthContext";

export default function LoginScreen({ navigation }) {
  const { login } = useContext(AuthContext);
  const realm = useRealm(); // Get realm instance here
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      await login(email, password, realm); // Pass realm instance
      // Navigation is handled automatically by conditional rendering
    } catch (error) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  // ... rest of your component remains the same
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1">
          {/* Header Gradient */}
          <LinearGradient
            colors={["#3B82F6", "#2563EB"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="px-6 pt-8 pb-20 rounded-b-[40px]"
          >
            <View className="items-center">
              <View className="w-20 h-20 bg-white/20 rounded-3xl items-center justify-center mb-4">
                <Ionicons name="cube" size={40} color="#FFFFFF" />
              </View>
              <Text className="text-white text-3xl font-bold">
                Welcome Back
              </Text>
              <Text className="text-white/80 text-base mt-2">
                Sign in to manage your inventory
              </Text>
            </View>
          </LinearGradient>

          {/* Login Form */}
          <View className="flex-1 px-6 pt-8">
            <View className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              {/* Email Input */}
              <View className="mb-5">
                <Text className="text-gray-700 text-xs font-semibold mb-2 ml-1">
                  EMAIL ADDRESS
                </Text>
                <View className="bg-gray-50 rounded-2xl px-4 py-4 flex-row items-center border border-gray-100">
                  <Ionicons name="mail-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    placeholder="Enter your email"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="flex-1 ml-3 text-gray-900 text-base"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              {/* Password Input */}
              <View className="mb-6">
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
                    placeholder="Enter your password"
                    value={password}
                    onChangeText={setPassword}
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
              </View>

              {/* Forgot Password */}
              <TouchableOpacity className="mb-6">
                <Text className="text-blue-600 text-sm font-semibold text-right">
                  Forgot Password?
                </Text>
              </TouchableOpacity>

              {/* Login Button */}
              <TouchableOpacity
                onPress={handleLogin}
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
                      Sign In
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Register Link */}
              <View className="flex-row justify-center items-center">
                <Text className="text-gray-600 text-sm">
                  Don't have an account?
                </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate("Register")}
                  className="ml-1"
                >
                  <Text className="text-blue-600 text-sm font-semibold">
                    Sign Up
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Social Login */}
            <View className="mt-8">
              <View className="flex-row items-center mb-6">
                <View className="flex-1 h-[1px] bg-gray-200" />
                <Text className="text-gray-500 text-sm mx-4">
                  OR CONTINUE WITH
                </Text>
                <View className="flex-1 h-[1px] bg-gray-200" />
              </View>

              <View className="flex-row gap-3">
                <TouchableOpacity className="flex-1 bg-white border border-gray-200 rounded-2xl py-3 flex-row items-center justify-center">
                  <Ionicons name="logo-google" size={20} color="#EA4335" />
                  <Text className="text-gray-700 font-semibold ml-2">
                    Google
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity className="flex-1 bg-white border border-gray-200 rounded-2xl py-3 flex-row items-center justify-center">
                  <Ionicons name="logo-apple" size={20} color="#000000" />
                  <Text className="text-gray-700 font-semibold ml-2">
                    Apple
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
