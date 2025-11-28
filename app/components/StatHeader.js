// components/StatsHeader.jsx
import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

const StatsHeader = ({
  subtitle = "Management",
  title = "Dashboard",
  onAddPress,
  addButtonVisible = true,
  stats = [],
  actionButton = null,
  bottomSection = null,
}) => {
  return (
    <>
      <LinearGradient
        colors={["#3B82F6", "#2563EB"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="px-6 pt-4 pb-8 rounded-b-[32px]"
      >
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-white/80 text-sm font-medium">
              {subtitle}
            </Text>
            <Text className="text-white text-3xl font-bold mt-1">{title}</Text>
          </View>
          {addButtonVisible && (
            <TouchableOpacity
              onPress={onAddPress}
              className="w-12 h-12 bg-white/20 rounded-2xl items-center justify-center"
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 10 }}
        >
          <View className="flex-row gap-3">
            {stats.map((stat, index) => (
              <View
                key={index}
                className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20"
                style={{ minWidth: stat.minWidth || 140 }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 mr-3">
                    <Text className="text-white/70 text-xs font-medium">
                      {stat.label}
                    </Text>
                    <Text
                      className={`text-white font-bold mt-1 ${stat.textSize || "text-2xl"}`}
                      numberOfLines={1}
                      adjustsFontSizeToFit={stat.adjustFont}
                    >
                      {stat.value}
                    </Text>
                  </View>
                  <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center">
                    <Ionicons name={stat.icon} size={20} color="#FFFFFF" />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </LinearGradient>

      {/* Optional Action Button */}
      {actionButton && (
        <View className="px-5 py-4">
          <TouchableOpacity
            onPress={actionButton.onPress}
            activeOpacity={0.9}
            className="overflow-hidden rounded-2xl"
          >
            <LinearGradient
              colors={["#3B82F6", "#2563EB"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="flex-row items-center justify-center py-4 px-6"
            >
              <Ionicons name={actionButton.icon} size={20} color="#FFFFFF" />
              <Text className="text-white font-semibold text-base ml-2">
                {actionButton.text}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* Optional Bottom Section */}
      {bottomSection}
    </>
  );
};

export default StatsHeader;
