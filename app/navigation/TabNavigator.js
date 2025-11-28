import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { View, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@realm/react";
import ProductsScreen from "../screens/ProductsScreen";
import SalesScreen from "../screens/SalesScreen";
import CartScreen from "../screens/CartScreen";
import AccountingScreen from "../screens/AccountingScreen";
import BillScreen from "../screens/BillScreen";

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  const insets = useSafeAreaInsets();
  const activeCarts = useQuery("Cart").filtered("status == 'active'");

  // Calculate the tab bar height based on platform and safe area
  const tabBarHeight = Platform.select({
    ios: 75 + insets.bottom,
    android: 75 + (insets.bottom > 0 ? insets.bottom : 10),
    default: 75 + insets.bottom,
  });

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#3B82F6",
        tabBarInactiveTintColor: "#9CA3AF",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#F3F4F6",
          borderTopWidth: 1,
          paddingTop: 8,
          paddingBottom: Platform.select({
            ios: insets.bottom > 0 ? insets.bottom - 10 : 8,
            android: insets.bottom > 0 ? insets.bottom : 10,
            default: 8,
          }),
          height: tabBarHeight,
          elevation: 20,
          shadowColor: "#000",
          shadowOffset: {
            width: 0,
            height: -4,
          },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 4,
          marginBottom: Platform.select({
            ios: 0,
            android: 4,
            default: 2,
          }),
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
        tabBarIcon: ({ focused, color }) => {
          let iconName;

          if (route.name === "Products") {
            iconName = focused ? "cube" : "cube-outline";
          } else if (route.name === "Sales") {
            iconName = focused ? "cash" : "cash-outline";
          } else if (route.name === "Cart") {
            iconName = focused ? "cart" : "cart-outline";
          } else if (route.name === "Billing") {
            iconName = focused ? "receipt" : "receipt-outline";
          } else if (route.name === "Accounting") {
            iconName = focused ? "stats-chart" : "stats-chart-outline";
          }

          return (
            <View>
              {focused && (
                <View className="absolute -inset-2">
                  <View className="w-12 h-12 bg-blue-100 rounded-2xl opacity-30" />
                </View>
              )}
              <Ionicons name={iconName} size={24} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{
          tabBarLabel: "Products",
        }}
      />
      <Tab.Screen
        name="Sales"
        component={SalesScreen}
        options={{
          tabBarLabel: "Sales",
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          tabBarLabel: "Cart",
          tabBarBadge: activeCarts.length > 0 ? activeCarts.length : undefined,
        }}
      />
      <Tab.Screen
        name="Billing"
        component={BillScreen}
        options={{
          tabBarLabel: "Billing",
        }}
      />
      <Tab.Screen
        name="Accounting"
        component={AccountingScreen}
        options={{
          tabBarLabel: "Accounting",
        }}
      />
    </Tab.Navigator>
  );
}
