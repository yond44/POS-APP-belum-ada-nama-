import React, { createContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BSON } from "realm"; // Add this import

export const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUserLoggedIn();
  }, []);

  const checkUserLoggedIn = async () => {
    try {
      const userData = await AsyncStorage.getItem("@user");
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error("Error checking user login status:", error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password, realmInstance) => {
    try {
      if (!realmInstance) {
        throw new Error("Database not initialized");
      }

      // Check if user exists in Realm
      const users = realmInstance
        .objects("User")
        .filtered(
          "email == $0 AND password == $1",
          email.toLowerCase(),
          password
        );

      if (users.length > 0) {
        const userData = {
          id: users[0]._id.toString(),
          email: users[0].email,
          name: users[0].name,
        };
        await AsyncStorage.setItem("@user", JSON.stringify(userData));
        setUser(userData);
        return userData;
      } else {
        throw new Error("Invalid email or password");
      }
    } catch (error) {
      throw error;
    }
  };

  const register = async (fullName, email, password, realmInstance) => {
    try {
      if (!realmInstance) {
        throw new Error("Database not initialized");
      }

      // Check if user already exists
      const existingUsers = realmInstance
        .objects("User")
        .filtered("email == $0", email.toLowerCase());

      if (existingUsers.length > 0) {
        throw new Error("Email already registered");
      }

      // Create new user in Realm
      let newUser;
      realmInstance.write(() => {
        newUser = realmInstance.create("User", {
          _id: new BSON.ObjectId(), // Using BSON here
          name: fullName,
          email: email.toLowerCase(),
          password: password, // In production, hash the password!
          createdAt: new Date(),
        });
      });

      const userData = {
        id: newUser._id.toString(),
        email: newUser.email,
        name: newUser.name,
      };

      await AsyncStorage.setItem("@user", JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem("@user");
      setUser(null);
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
