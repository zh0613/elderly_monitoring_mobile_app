import { NavigationContainer, NavigationProp, useNavigation } from "@react-navigation/native";
import RootNavigator from "./navigations/RootNavigator";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";

import { AuthProvider, useAuth } from "./navigations/AuthContext";
import { ToastProvider } from "@gluestack-ui/toast";

import { useEffect, useState } from "react";

import { GestureHandlerRootView } from 'react-native-gesture-handler';


const queryClient = new QueryClient();

export default function App() {


  

   return (
    
      <QueryClientProvider client={queryClient}>
        <GluestackUIProvider mode="light">
          <ToastProvider>
            <NavigationContainer>
              <AuthProvider>
                <RootNavigator />
              </AuthProvider>
            </NavigationContainer>
          </ToastProvider>
        </GluestackUIProvider>
      </QueryClientProvider>

  );
}


// const BACKGROUND_FETCH_TASK = "background-fetch";

// TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
//   try {
//     // Do your background data fetch here
//     console.log("Background fetch running");

//     // Simulate fetching data from an API
//     const response = await fetch(
//       "https://jsonplaceholder.typicode.com/todos/1"
//     );
//     const data = await response.json();
//     console.log("Fetched data:", data);

//     return BackgroundFetch.BackgroundFetchResult.NewData;
//   } catch (error) {
//     console.log("Background fetch failed:", error);
//     return BackgroundFetch.BackgroundFetchResult.Failed;
//   }
// });

// async function registerBackgroundFetchAsync() {
//   return BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
//     minimumInterval: 15 * 60, // 15 minutes
//     stopOnTerminate: false, // Continue running after app is terminated
//     startOnBoot: true, // Start background fetch after device reboot
//   });
// }

// async function unregisterBackgroundFetchAsync() {
//   return BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
// }

// const LOCATION_TASK_NAME = "BACKGROUND_LOCATION_TASK";

// TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
//   if (error) {
//     console.error("Task error:", error);
//     return;
//   }
//   console.log("🎉 Background task triggered!");
//   if (data) {
//     const { locations } = data as any;
//     const { latitude, longitude } = locations[0].coords;

//     console.log("📍 Background Location:", latitude, longitude);

//     try {
//       const userId = await AsyncStorage.getItem("userId");
//       if (userId) {
//         await updateUserLocation(userId, latitude, longitude);
//       }
//     } catch (err) {
//       console.error("❌ Failed to send location:", err);
//     }
//   }
// });


// useEffect(() => {
//     const startTracking = async () => {
//       console.log("🚀 Starting location tracking...");
//       const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
//       if (fgStatus !== "granted") {
//         console.warn("Foreground permission not granted");
//         return;
//       }

//       const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
//       if (bgStatus !== "granted") {
//         console.warn("Background permission not granted");
//         return;
//       }

//       const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
//       if (!hasStarted) {
//         await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
//           accuracy: Location.Accuracy.High,
//           timeInterval: 5000, // 5s
//           distanceInterval: 0,
//           showsBackgroundLocationIndicator: true,
//           foregroundService: {
//             notificationTitle: "Tracking Location",
//             notificationBody: "Your location is being shared with caregiver",
//           },
//         });
//         console.log("✅ Background location started");
//       }
//     };

//     startTracking();
//   }, []);