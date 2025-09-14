import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { HStack } from "@/components/ui/hstack";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useAuth } from "@/src/navigations/AuthContext";
import { fetchUserProfile, getFallsByElderly, markFalseAlert } from "@/src/services/api";
import React, { useEffect, useState } from "react";
import { ScrollView, Alert } from "react-native";
import { Image } from "react-native"; 
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export default function FallDetection() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notificationPermission, setNotificationPermission] = useState(false);
  const [scheduledNotifications, setScheduledNotifications] = useState(new Set()); 
  const { authData } = useAuth();
  const [caregiverId, setCaregiverId] = useState<string | null>(null);
  const [elderlyId, setElderlyId] = useState<string | null>(null);

  useEffect(() => {
    setupNotifications();
  }, []);

  const setupNotifications = async () => {
    try {
      const hasPermission = await registerForPushNotificationsAsync();
      setNotificationPermission(hasPermission);

      await Notifications.setNotificationCategoryAsync(
        'fall_alert',
        [
          {
            identifier: 'confirm_fall',
            buttonTitle: '🚨 Confirm Emergency',
            options: {
              isDestructive: false,
              isAuthenticationRequired: false,
            },
          },
          {
            identifier: 'false_alert',
            buttonTitle: '✅ False Alert',
            options: {
              isDestructive: false,
              isAuthenticationRequired: false,
            },
          },
        ],
        {
          customDismissAction: true,
        }
      );

      const responseListener = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          handleNotificationResponse(response);
        }
      );

      return () => {
        responseListener.remove();
      };
    } catch (error) {
      console.error('Error setting up notifications:', error);
    }
  };

  const registerForPushNotificationsAsync = async () => {
    if (!Device.isDevice) {
      Alert.alert('Error', 'Push notifications only work on physical devices');
      return false;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        Alert.alert('Permission Required', 'Please enable notifications to receive fall alerts');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error registering for notifications:', error);
      return false;
    }
  };

  const handleNotificationResponse = async (response) => {
    const { actionIdentifier, notification } = response;
    const { fallId, elderlyName } = notification.request.content.data;

    console.log('Notification action:', actionIdentifier, 'for fall:', fallId);

    switch (actionIdentifier) {
      case 'confirm_fall':
        await handleFalseAlert(fallId, false); 
        Alert.alert('Emergency Confirmed', `Emergency services have been notified for ${elderlyName}`);
        break;
      case 'false_alert':
        await handleFalseAlert(fallId, true); 
        Alert.alert('False Alert', `Fall alert for ${elderlyName} has been marked as false`);
        break;
      case 'default':
        Alert.alert('Fall Alert', `Check on ${elderlyName} - Fall detected 2 minutes ago`);
        break;
    }
  };

  const scheduleFallNotificationWithDelay = async (fallData, delaySeconds) => {
    if (!notificationPermission) {
      console.warn('Notification permission not granted');
      return;
    }

    if (scheduledNotifications.has(fallData._id)) {
      return;
    }

    try {
      const elderlyName = fallData.elderlyId?.fullname || "Unknown Elderly";
      const notificationId = `fall-alert-${fallData._id}`;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "🚨 Dangerous ALERT - Action Required",
          body: `${elderlyName} may have ${fallData.status}. Please check immediately or mark as false alert.`,
          data: {
            fallId: fallData._id,
            elderlyName: elderlyName,
            elderlyId: fallData.elderlyId?._id,
            detectedAt: fallData.detectedAt,
            status: fallData.status,
            type: 'fall_alert',
          },
          sound: 'default',
          categoryIdentifier: 'fall_alert',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: delaySeconds, 
        },
        identifier: notificationId,
      });

      setScheduledNotifications(prev => new Set([...prev, fallData._id]));

      console.log(`Scheduled fall notification for ${elderlyName} in ${delaySeconds} seconds`);
    } catch (error) {
      console.error('Error scheduling fall notification:', error);
    }
  };

  const cancelFallNotification = async (fallId) => {
    try {
      const notificationId = `fall-alert-${fallId}`;
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      
      setScheduledNotifications(prev => {
        const newSet = new Set(prev);
        newSet.delete(fallId);
        return newSet;
      });

      console.log(`Cancelled fall notification for ${fallId}`);
    } catch (error) {
      console.error('Error cancelling fall notification:', error);
    }
  };

  useEffect(() => {
    const init = async () => {
      const user = await fetchUserProfile(authData._id);

      if (!user) return;

      if (user.role === "caregiver") {
        setCaregiverId(user._id);

        if (user.extraData?.assignedElderly?.length > 0) {
          setElderlyId(user.extraData.assignedElderly[0]._id);
        }
      } else if (user.role === "elderly") {
        console.log("Elderly user detected:", user);
        setElderlyId(user.extraData._id);
      }
    };
    init();
  }, [authData._id]);

  useEffect(() => {
    if (!elderlyId) return;

    const fetchData = async () => {
      try {
        const data = await getFallsByElderly(elderlyId);
        const now = new Date();
        const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
        
        const recentFalls = data.filter(fall => {
          const fallTime = new Date(fall.detectedAt);
          return (
            (fall.status === "fall" || fall.status === "inactivity" || fall.status === "noperson") &&
            !fall.falseAlert &&
            !scheduledNotifications.has(fall._id) &&
            fallTime > twoMinutesAgo 
          );
        });

        if (authData.role === "caregiver") {
          for (const fall of recentFalls) {
            const fallTime = new Date(fall.detectedAt);
            const twoMinutesFromFall = new Date(fallTime.getTime() + 2 * 60 * 1000);
            const remainingSeconds = Math.max(0, Math.floor((twoMinutesFromFall.getTime() - now.getTime()) / 1000));
            
            if (remainingSeconds > 0) {
              await scheduleFallNotificationWithDelay(fall, remainingSeconds);
            }
          }
        }

        setNotifications(data);
      } catch (err) {
        console.error("Error fetching fall records:", err);
      } finally {
        setLoading(false);
      }
    };

      setLoading(true);
      fetchData();

      const interval = setInterval(fetchData, 5000);

      return () => clearInterval(interval);
  }, [elderlyId, scheduledNotifications, notificationPermission]);

  const handleFalseAlert = async (fallId: string, falseAlert: boolean) => {
    try {
      const updated = await markFalseAlert(fallId, falseAlert);

      if (falseAlert) {
        await cancelFallNotification(fallId);
      }

      setNotifications(prev =>
        prev.map(n => (n._id === updated._id ? updated : n))
      );

      if (falseAlert) {
        Alert.alert('Success', 'Marked as false alert and cancelled notification');
      } else {
        Alert.alert('Success', 'Fall confirmed - emergency procedures initiated');
      }
    } catch (err) {
      console.error("Error marking false alert:", err);
      Alert.alert('Error', 'Failed to update fall status');
    }
  };

  const testFallNotification = async () => {
    if (!notificationPermission) {
      Alert.alert('Error', 'Notification permission not granted');
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🚨 TEST FALL ALERT",
        body: "This is a test notification for fall detection",
        data: {
          fallId: 'test-123',
          elderlyName: 'Test User',
          type: 'fall_alert_test',
        },
        sound: 'default',
        categoryIdentifier: 'fall_alert',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3, 
      },
    });

    Alert.alert('Test Scheduled', 'Test notification will appear in 3 seconds');
  };

  if (loading) {
    return (
      <Box className="flex-1 items-center justify-center">
        <Spinner size="large" />
        <Text className="mt-2">Loading notifications...</Text>
      </Box>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50 p-4">
      <VStack>
        {/* Debug button - remove in production */}
        {/* {__DEV__ && (
          <Button onPress={testFallNotification} className="mb-4 bg-blue-500">
            <ButtonText>Fall Detected</ButtonText>
          </Button>
        )} */}

        {notifications.length === 0 ? (
          <Text className="text-center text-lg text-gray-500">
            No fall notifications yet 🎉
          </Text>
        ) : (
          notifications.map((item, index) => (
            <Box
              key={index}
              className="m-4 bg-white p-4 rounded-2xl shadow-md"
            >
              <HStack space="md" className="items-center">
                <VStack className="flex-1">
                  <Text className="font-bold text-lg">
                    {item.elderlyId?.fullname || "Unknown Elderly"}
                  </Text>
                  <Text className="text-gray-500 text-sm">
                    {new Date(item.detectedAt).toLocaleString()}
                  </Text>
                  <Text
                    className={
                      item.status === "person"
                        ? "text-green-600 mt-1 font-bold"
                        : "text-red-600 mt-1 font-bold"
                    }
                  >
                    {item.status === "fall"
                    ? "⚠️ Fall Detected!"
                    : item.status === "person"
                    ? "✅ Person Detected"
                    : item.status === "inactivity"
                    ? "⚠️ Inactivity Detected"
                    : item.status === "noperson"
                    ? "⚠️ No Person Detected"
                    : "Safe"}
                  </Text>

                  {/* Show notification status */}
                  {scheduledNotifications.has(item._id) && !item.falseAlert && (
                    <Text className="text-blue-600 text-xs mt-1">
                      🔔 Notification scheduled (2 minutes)
                    </Text>
                  )}
                </VStack>
              </HStack>

              {item.imageBase64 && (
                <Box className="mt-3 rounded-xl overflow-hidden border border-gray-200">
                  <Image
                    source={{ uri: `data:image/jpeg;base64,${item.imageBase64}` }}
                    style={{ width: "100%", height: 200, resizeMode: "cover" }}
                  />
                </Box>
              )}

              {authData.role === "elderly" && 
              (item.status !== "person") && (
                <HStack space="sm" className="mt-3">
                  <Button
                    className="bg-red-500 flex-1 rounded-lg"
                    onPress={() => handleFalseAlert(item._id, true)}
                  >
                    <ButtonText className="text-white">False Alert</ButtonText>
                  </Button>
                  <Button
                    className="bg-green-500 flex-1"
                    onPress={() => handleFalseAlert(item._id, false)}
                  >
                    <ButtonText className="text-white">Confirm</ButtonText>
                  </Button>
                </HStack>
              )}

              {item.falseAlert && (
                <Text className="text-yellow-600 mt-2 font-semibold">
                  ⚠️ False Alert
                </Text>
              )}
            </Box>
          ))
        )}
      </VStack>
    </ScrollView>
  );
}