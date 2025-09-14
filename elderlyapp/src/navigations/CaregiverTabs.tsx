import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "react-native-vector-icons/Ionicons";
import Settings from "../scenes/Common/SettingsScreen";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LinkElderlyScreen from "../scenes/caregiver/linkElderlyScreen";
import Location from "../scenes/caregiver/locationScreen";
import FallDetection from "../scenes/caregiver/elderlyFallScreen";
import Reminder from "../scenes/elderly/reminderScreen";

export type LinkStackParamList = {
  Settings: undefined;
  Link: undefined;
};

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<LinkStackParamList>();

function CaregiverLinkStack() {
  return (
    <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
      <Stack.Screen 
        name="Settings" 
        component={Settings} 
        options={{ headerShown: true }}
      />
      <Stack.Screen 
        name="Link" 
        component={LinkElderlyScreen} 
        options={({ route }) => ({ 
          title:  "Link Elderly",
          headerBackTitle: "Back",
                headerShown: true
        })}
      />
    </Stack.Navigator>
  );
}

export default function CaregiverTabs() {
  return (
    <Tab.Navigator id={undefined}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let icon;

          switch (route.name) {
            case 'Fall Alert': icon = 'warning-outline'; break;
            case 'Check-In':
              icon = 'checkmark-done-outline';
              break;
            case 'Location':
              icon = 'map-outline';
              break;
            case 'Settings':
              icon = 'settings-outline';
              break;
              case 'Reminders': icon = 'alarm-outline'; break;
          }

          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      
      <Tab.Screen name="Fall Alert" component={FallDetection} />
      <Tab.Screen name="Location" component={Location} />
      <Tab.Screen name="Reminders" component={Reminder} />
      <Tab.Screen name="Settings" component={CaregiverLinkStack} options={{ headerShown: false }} />
    </Tab.Navigator>
  );
}
