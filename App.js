// This MUST be the first import
import "react-native-get-random-values";

import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { RealmProvider } from "@realm/react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./app/context/AuthContext";
import AppNavigator from "./app/navigation/AppNavigator";
import { realmConfig } from "./app/db/RealmConfig";
import "./global.css";

export default function App() {
  return (
    <SafeAreaProvider>
      <RealmProvider {...realmConfig}>
        <AuthProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </AuthProvider>
      </RealmProvider>
    </SafeAreaProvider>
  );
}
