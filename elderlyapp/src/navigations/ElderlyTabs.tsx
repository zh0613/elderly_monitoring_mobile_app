
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';

import Reminder from '../scenes/elderly/reminderScreen';
import Settings from '../scenes/Common/SettingsScreen';
import Colors from '../constant/colors'; 
import Record from '../scenes/elderly/recordScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CategoryScreen from '../scenes/elderly/showFullRecordScreen';
import LinkElderlyScreen from '../scenes/caregiver/linkElderlyScreen';
import { useEffect, useState } from 'react';
import { getPendingInvites } from '../services/api';
import { useAuth } from './AuthContext';
import FallDetection from '../scenes/caregiver/elderlyFallScreen';

type RecordStackParamList = {
  RecordMain: undefined;
  Category: { label: string };
};

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RecordStackParamList>();

function ElderlyRecordStack() {
  return (
    <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
      <Stack.Screen 
        name="RecordMain" 
        component={Record} 
        options={{ 
          title: "Record",
          headerShown: true }}
      />
      <Stack.Screen 
        name="Category" 
        component={CategoryScreen} 
        options={({ route }) => ({ 
          title: route.params?.label || "Category",
          headerBackTitle: "Back",
                headerShown: true
        })}
      />
    </Stack.Navigator>
  );
}

export type LinkStackParamList = {
  Settings: undefined;
  Link: undefined;
};

const Tab2 = createBottomTabNavigator();
const Stack2 = createNativeStackNavigator<LinkStackParamList>();

function CaregiverLinkStack() {
  return (
    <Stack2.Navigator id={undefined} screenOptions={{ headerShown: false }}>
      <Stack2.Screen 
        name="Settings" 
        component={Settings} 
        options={{ headerShown: true }}
      />
      <Stack2.Screen 
        name="Link" 
        component={LinkElderlyScreen} 
        options={({ route }) => ({ 
          title:  "Link Elderly",
          headerBackTitle: "Back",
                headerShown: true
        })}
      />
    </Stack2.Navigator>
  );
}

export default function ElderlyTabs() {
   const { authData } = useAuth(); 
  const [pendingInvites, setPendingInvites] = useState<number>(0);
   useEffect(() => {
      const fetchPendingInvites = async () => {
          try {
          
          const res = await getPendingInvites(authData._id);
          setPendingInvites(res.length);
  
          } catch (error) {
          console.error("Error fetching invitations", error);
          }
      };
  
      fetchPendingInvites();
  
      const interval = setInterval(fetchPendingInvites, 10000);
      return () => clearInterval(interval);
      }, []);
  return (
    <Tab.Navigator id={undefined}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let icon;

          switch (route.name) {

            case 'Fall Alert': icon = 'warning-outline'; break;
            case "Record":icon = 'document-text-outline'; break;
            case 'Reminders': icon = 'alarm-outline'; break;
            case 'Settings': icon = 'settings-outline'; break;
          }

          return <Ionicons name={icon} size={size} color={color} />;
        },
        tabBarActiveTintColor: Colors.main,
        tabBarInactiveTintColor: Colors.inactive,
      })}
    >
   
      <Tab.Screen name="Fall Alert" component={FallDetection} />
      <Tab.Screen name="Record" component={ElderlyRecordStack} options={{ headerShown: false }}  />
      <Tab.Screen name="Reminders" component={Reminder} />
      <Tab.Screen name="Settings" component={CaregiverLinkStack} options={{ headerShown: false, 
      tabBarBadge: pendingInvites > 0 ? pendingInvites : undefined,
      tabBarBadgeStyle: { 
        backgroundColor: "red", 
        color: "white"  // if showing numbers
      } }} />
    </Tab.Navigator>
  );
}
