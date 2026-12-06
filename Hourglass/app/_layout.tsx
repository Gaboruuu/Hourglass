import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { createStackNavigator } from "@react-navigation/stack";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  TouchableOpacity,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeProvider } from "@/context/ThemeContext";
import { UserProvider, useUser } from "@/context/UserContext";
import { FilterProvider } from "@/context/FilterContext";
import Footer from "@/components/layout/Footer";
import CustomDrawerContent from "@/components/layout/CustomDrawerContent";
import HomeScreen from "@/app/home";
import SettingsScreen from "@/app/settings";
import EventsScreen from "@/app/(events)/events";
import PermanentEventsScreen from "@/app/(events)/permanent";
import LoginScreen from "@/app/(auth)/login";
import CurrentEvents from "@/app/(events)/current";
import AdminScreen from "@/app/(admin)/admin";
import AddGameScreen from "@/app/(admin)/add-game";
import AddEventScreen from "@/app/(admin)/add-event";
import DebugNotificationsScreen from "@/app/(admin)/debug-notifications";
import { useRouter } from "expo-router";
import { RegionProvider, useRegionContext } from "@/context/RegionContext";
import * as SplashScreen from "expo-splash-screen";
import NotificationPreferencesScreen from "./notification";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "@/utils/logger";
import NotificationService from "@/data/NotificationManager";
import { EventsProvider } from "@/context/EventsContext";
import { NotificationHistoryProvider } from "@/context/NotificationHistoryContext";
import { useNotificationHistory } from "@/context/NotificationHistoryContext";
import UpdatePopup from "@/components/ui/UpdatePopup";

// Prevent auto-hiding splash screen
SplashScreen.preventAutoHideAsync();

const Drawer = createDrawerNavigator();
const Stack = createStackNavigator();

function DrawerNavigator() {
  const { user } = useUser();
  const { colors } = useTheme();

  return (
    <Drawer.Navigator
      initialRouteName="Home"
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={({ navigation }) => ({
        swipeEdgeWidth: 80,
        headerStyle: {
          backgroundColor: colors.surface,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.textPrimary,
        headerRight: () => (
          <TouchableOpacity
            onPress={() => (navigation as any).navigate("NotificationDebug")}
            style={{ marginRight: 16 }}
          >
            <Ionicons name="notifications-outline" size={24} color="#FF6B6B" />
          </TouchableOpacity>
        ),
        drawerInactiveTintColor: colors.textPrimary,
        drawerActiveTintColor: colors.primary,
      })}
    >
      <Drawer.Screen name="Home" component={HomeScreen} />
      <Drawer.Screen name="Settings" component={SettingsScreen} />
      <Drawer.Screen name="Events" component={EventsScreen} />
      <Drawer.Screen
        name="Permanent-events"
        component={PermanentEventsScreen}
      />
      {!user && <Drawer.Screen name="Login" component={LoginScreen} />}
      {user?.admin && <Drawer.Screen name="Admin" component={AdminScreen} />}
    </Drawer.Navigator>
  );
}

function RootStack() {
  const { colors } = useTheme();
  const { user } = useUser();
  return (
    <View style={{ flex: 1 }}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.textPrimary,
        }}
      >
        {/* Drawer Navigator */}
        <Stack.Screen
          name="Drawer"
          component={DrawerNavigator}
          options={{ headerShown: false }}
        />
        {/* Non-Drawer Screens */}
        <Stack.Screen name="CurrentEvents" component={CurrentEvents} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen
          name="Permanent-events"
          component={PermanentEventsScreen}
        />
        {/* Admin screens only exist for admins (the server checks every write too) */}
        {user?.admin && (
          <>
            <Stack.Screen name="Admin" component={AdminScreen} />
            <Stack.Screen name="AddGame" component={AddGameScreen} />
            <Stack.Screen name="AddEvent" component={AddEventScreen} />
          </>
        )}
        {/* Local testing tool: only when running from the project, never in builds */}
        {__DEV__ && (
          <Stack.Screen
            name="DebugNotifications"
            component={DebugNotificationsScreen}
          />
        )}
        <Stack.Screen
          name="NotificationPreferences"
          component={NotificationPreferencesScreen}
        />
        <Stack.Screen
          name="NotificationDebug"
          component={require("./notification-debug").default}
          options={{ title: "Notifications" }}
        />
      </Stack.Navigator>
      <Footer />
    </View>
  );
}

function AppContent() {
  const { colors } = useTheme();
  const { isLoading: userLoading } = useUser();
  const { addNotification, removeNotification } = useNotificationHistory();
  const [appIsReady, setAppIsReady] = useState(false);
  const regionContext = useRegionContext();

  // Initialize app
  useEffect(() => {
    async function prepare() {
      try {
        // Configure notifications on app startup
        await NotificationService.configureNotifications();

        // Register triggered notification callback
        NotificationService.setNotificationTriggeredCallback((entry) => {
          addNotification({
            gameName: entry.gameName,
            gameId: entry.gameId,
            eventName: entry.eventName,
            eventType: entry.eventType,
            notificationType: entry.notificationType,
            timestamp: entry.timestamp,
            title: entry.title,
            body: entry.body,
            status: "triggered",
            isGroup: entry.isGroup,
            groupedEventNames: entry.groupedEventNames,
          });
        });

        // Register scheduled notification callback
        NotificationService.setNotificationScheduledCallback((entry) => {
          addNotification({
            id: entry.id,
            gameName: entry.gameName,
            gameId: entry.gameId,
            eventName: entry.eventName,
            eventType: entry.eventType,
            notificationType: entry.notificationType,
            timestamp: entry.timestamp,
            title: entry.title,
            body: entry.body,
            status: "scheduled",
            isGroup: entry.isGroup,
            groupedEventNames: entry.groupedEventNames,
          });
        });

        // Register cancelled notification callback
        NotificationService.setNotificationCancelledCallback((id) => {
          removeNotification(id);
        });

        logger.success(
          "App",
          "App initialized - notifications configured, splash hidden",
        );

        // Mark app as ready and hide splash screen
        setAppIsReady(true);
        await SplashScreen.hideAsync();
      } catch (error) {
        logger.error("App", "App initialization failed during startup", error);
      }
    }

    prepare();
  }, [addNotification, removeNotification]);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    rootContainer: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.background,
    },
    loadingText: {
      marginTop: 10,
      fontSize: 16,
      color: colors.textPrimary,
    },
  });

  // Show loading screen while checking authentication
  if (userLoading || !appIsReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.rootContainer}>
      <StatusBar backgroundColor={colors.background} />
      <View style={styles.container}>
        <RootStack />
      </View>
      {/* After the app so it draws on top of every screen */}
      <UpdatePopup />
    </View>
  );
}

// Component to sync permanentEventsManager with RegionContext
function RegionSync({ children }: { children: React.ReactNode }) {
  const regionContext = useRegionContext();

  useEffect(() => {
    // Import here to avoid circular dependency
    const permanentEventsManager =
      require("@/data/permanentEvents/PermanentEventsManager").default;

    // Sync permanent events manager with region context
    permanentEventsManager.syncWithRegionContext(regionContext);
  }, [regionContext.region]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <UserProvider>
          <NotificationHistoryProvider>
            <RegionProvider>
              <RegionSync>
                <EventsProvider>
                  <FilterProvider>
                    <AppContent />
                  </FilterProvider>
                </EventsProvider>
              </RegionSync>
            </RegionProvider>
          </NotificationHistoryProvider>
        </UserProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
