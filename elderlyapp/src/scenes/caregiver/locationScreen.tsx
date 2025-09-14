import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { useAuth } from "@/src/navigations/AuthContext";
import { fetchUserProfile, getElderlyLocation } from "@/src/services/api";
import React, { useEffect, useState } from "react";
import MapView, { Marker, Circle } from "react-native-maps";
import { Alert, Modal, ScrollView, Switch } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import DateTimePicker from '@react-native-community/datetimepicker';

interface TimeRule {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
    isActive: boolean;
}

interface LocationAlert {
    id: string;
    elderlyId: string;
    caregiverId: string;
    type: string;
    distance: number;
    ruleName: string;
    location: { latitude: number; longitude: number };
    homeLocation: { latitude: number; longitude: number };
    safeRadius: number;
    timestamp: string;
    acknowledged: boolean;
}

export default function Location() {
    const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [homeLocation, setHomeLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [isSettingHome, setIsSettingHome] = useState(false);
    const [safeRadius, setSafeRadius] = useState(200); 
    const [showSettings, setShowSettings] = useState(false);
    const [lastNotificationTime, setLastNotificationTime] = useState<number>(0);
    const [locationAlerts, setLocationAlerts] = useState<LocationAlert[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [activeButton, setActiveButton] = useState<string | null>(null);
    
    const [timeRules, setTimeRules] = useState<TimeRule[]>([
        {
            id: '1',
            name: 'Sleep Time',
            startTime: '18:00',
            endTime: '06:00',
            isActive: true
        },
        {
            id: '2', 
            name: 'Rest Time',
            startTime: '13:00',
            endTime: '15:00',
            isActive: false
        }
    ]);
    const [showTimeSettings, setShowTimeSettings] = useState(false);
    const [editingRule, setEditingRule] = useState<TimeRule | null>(null);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [timePickerType, setTimePickerType] = useState<'start' | 'end'>('start');
    
    const { authData } = useAuth();
    const [caregiverId, setCaregiverId] = useState<string | null>(null);
    const [elderlyId, setElderlyId] = useState<string | null>(null);

    useEffect(() => {
        if (elderlyId) {
            loadSettings();
            loadLocationAlerts();
        }
    }, [elderlyId]);

    useEffect(() => {
        const init = async () => {
            const user = await fetchUserProfile(authData._id);
            if (user) {
                const caregiver = await fetchUserProfile(user._id);
                console.log("User ID:", caregiver);
                console.log("Caregiver ID:", caregiver.extraData?._id);
                setCaregiverId(caregiver.extraData?._id);
                
                if (caregiver?.extraData?.assignedElderly?.length > 0) {
                    console.log('hello')
                    const elderlyIdValue = caregiver.extraData.assignedElderly[0]._id;
                    setElderlyId(elderlyIdValue); 
                    console.log("Elderly ID:", elderlyIdValue);
                    
                    await loadSettings(elderlyIdValue);
                    await loadLocationAlerts(elderlyIdValue);
                }
            }
        };
        init();
    }, []);

    const loadSettings = async (elderlyIdParam?: string) => {
        try {
            const targetElderlyId = elderlyIdParam || elderlyId;
            if (!targetElderlyId) {
                console.log('No elderlyId available for loading settings');
                return;
            }

            console.log('Loading settings for elderlyId:', targetElderlyId);
            
            const savedHome = await AsyncStorage.getItem(`homeLocation_${targetElderlyId}`);
            const savedRadius = await AsyncStorage.getItem(`safeRadius_${targetElderlyId}`);
            const savedRules = await AsyncStorage.getItem(`timeRules_${targetElderlyId}`);
            
            if (savedHome) {
                const homeLocationData = JSON.parse(savedHome);
                console.log('Loaded home location:', homeLocationData);
                setHomeLocation(homeLocationData);
            }
            if (savedRadius) {
                setSafeRadius(parseInt(savedRadius));
            }
            if (savedRules) {
                setTimeRules(JSON.parse(savedRules));
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    };

    const loadLocationAlerts = async (elderlyIdParam?: string) => {
        try {
            const targetElderlyId = elderlyIdParam || elderlyId;
            if (!targetElderlyId) {
                console.log('No elderlyId available for loading alerts');
                return;
            }

            const savedAlerts = await AsyncStorage.getItem(`locationAlerts_${targetElderlyId}`);
            if (savedAlerts) {
                const alerts = JSON.parse(savedAlerts);
                const yesterday = new Date();
                yesterday.setHours(yesterday.getHours() - 24);
                const filteredAlerts = alerts.filter((alert: LocationAlert) => 
                    new Date(alert.timestamp) > yesterday
                );
                setLocationAlerts(filteredAlerts);
                
                if (filteredAlerts.length !== alerts.length) {
                    await AsyncStorage.setItem(`locationAlerts_${targetElderlyId}`, JSON.stringify(filteredAlerts));
                }
            }
        } catch (error) {
            console.error('Error loading location alerts:', error);
        }
    };

    const saveLocationAlerts = async (alerts: LocationAlert[]) => {
        try {
            await AsyncStorage.setItem(`locationAlerts_${elderlyId}`, JSON.stringify(alerts));
        } catch (error) {
            console.error('Error saving location alerts:', error);
        }
    };

    const saveSettings = async () => {
    try {
        if (!elderlyId) {
            console.warn('Cannot save settings: elderlyId is null');
            return;
        }

        console.log('Saving settings for elderlyId:', elderlyId);
        
        if (homeLocation) {
            console.log('Saving home location:', homeLocation);
            await AsyncStorage.setItem(`homeLocation_${elderlyId}`, JSON.stringify(homeLocation));
        }
        await AsyncStorage.setItem(`safeRadius_${elderlyId}`, safeRadius.toString());
        await AsyncStorage.setItem(`timeRules_${elderlyId}`, JSON.stringify(timeRules));
        
        console.log('Settings saved successfully');
    } catch (error) {
        console.error('Error saving settings:', error);
    }
};

    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
        const R = 6371000; 
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c; 
    };

    const isWithinTimeRule = (): { inRule: boolean; ruleName: string } => {
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();

        for (const rule of timeRules) {
            if (!rule.isActive) continue;

            const [startHour, startMin] = rule.startTime.split(':').map(Number);
            const [endHour, endMin] = rule.endTime.split(':').map(Number);
            
            const startTime = startHour * 60 + startMin;
            const endTime = endHour * 60 + endMin;

            if (startTime > endTime) {
                if (currentTime >= startTime || currentTime <= endTime) {
                    return { inRule: true, ruleName: rule.name };
                }
            } else {
                if (currentTime >= startTime && currentTime <= endTime) {
                    return { inRule: true, ruleName: rule.name };
                }
            }
        }

        return { inRule: false, ruleName: '' };
    };


    const checkTimedGeofence = async (currentLocation: { latitude: number; longitude: number }) => {
        if (!homeLocation) return;

        const distance = calculateDistance(
            homeLocation.latitude,
            homeLocation.longitude,
            currentLocation.latitude,
            currentLocation.longitude
        );

        const { inRule, ruleName } = isWithinTimeRule();

        if (distance > safeRadius && inRule) {
            const now = Date.now();

            if (now - lastNotificationTime > 60 * 60 * 1000) { // <-- 1 hour
                await sendTimedGeofenceAlert(distance, ruleName);
                setLastNotificationTime(now);
            }
        }
    };

    const sendTimedGeofenceAlert = async (distance: number, ruleName: string) => {
        try {

            const alertId = `alert_${Date.now()}`;
            const newAlert: LocationAlert = {
                id: alertId,
                elderlyId: elderlyId || '',
                caregiverId: caregiverId || '',
                type: 'timed_geofence_violation',
                distance: Math.round(distance),
                ruleName,
                location: location!,
                homeLocation: homeLocation!,
                safeRadius,
                timestamp: new Date().toISOString(),
                acknowledged: false,
            };

            // Add to alerts list
            const updatedAlerts = [newAlert, ...locationAlerts];
            setLocationAlerts(updatedAlerts);
            await saveLocationAlerts(updatedAlerts);

            // Send local notification
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: "🚨 Time-Based Location Alert",
                    body: `Elderly is ${Math.round(distance)}m away from home during ${ruleName} (${new Date().toLocaleTimeString()})`,
                    data: {
                        alertId,
                        type: 'timed_geofence_violation',
                        distance: Math.round(distance),
                        ruleName,
                        elderlyId,
                        caregiverId,
                        timestamp: new Date().toISOString(),
                        location: location,
                        homeLocation: homeLocation,
                        safeRadius,
                    },
                    sound: 'default',
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                    seconds: 1,
                },
            });

           
            console.log('Timed geofence alert sent:', {
                distance: Math.round(distance),
                safeRadius,
                ruleName,
                elderlyId,
            });

        } catch (error) {
            console.error('Error sending timed geofence alert:', error);
        }
    };

    // Acknowledge alert
    const acknowledgeAlert = async (alertId: string) => {
        const updatedAlerts = locationAlerts.map(alert =>
            alert.id === alertId ? { ...alert, acknowledged: true } : alert
        );
        setLocationAlerts(updatedAlerts);
        await saveLocationAlerts(updatedAlerts);
    };

    // Clear all alerts
    const clearAllAlerts = async () => {
        Alert.alert(
            'Clear All Alerts',
            'Are you sure you want to clear all location alerts?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear All',
                    style: 'destructive',
                    onPress: async () => {
                        setLocationAlerts([]);
                        await AsyncStorage.removeItem(`locationAlerts_${elderlyId}`);
                    }
                }
            ]
        );
    };

    // Handle setting home location
    const handleSetHomeLocation = () => {
        if (!location) {
            Alert.alert('Error', 'Current location not available. Please wait for location to load.');
            return;
        }

        Alert.alert(
            'Set Home Location',
            'Set current elderly location as home?',
            [
                { text: 'Cancel', style: 'cancel' },
                { 
                    text: 'Set Home', 
                    onPress: async () => {
                        setHomeLocation(location);
                        await saveSettings();
                        Alert.alert('Success', 'Home location set successfully!');
                    }
                },
            ]
        );
    };

    // Handle manual home location setting on map
    const handleMapPress = (event: any) => {
        if (isSettingHome) {
            const coordinate = event.nativeEvent.coordinate;
            setHomeLocation(coordinate);
            setIsSettingHome(false);
            saveSettings();
            Alert.alert('Success', 'Home location set successfully!');
        }
    };

    // Time rule management
    const handleEditRule = (rule: TimeRule) => {
        setEditingRule({ ...rule });
        setShowTimeSettings(true);
    };

    const handleSaveRule = () => {
        if (editingRule) {
            setTimeRules(prev => 
                prev.map(rule => rule.id === editingRule.id ? editingRule : rule)
            );
            setEditingRule(null);
            saveSettings();
        }
        setShowTimeSettings(false);
    };

    const handleTimeChange = (event: any, selectedTime?: Date) => {
        if (selectedTime && editingRule) {
            const timeString = selectedTime.toLocaleTimeString('en-US', { 
                hour12: false, 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            if (timePickerType === 'start') {
                setEditingRule({ ...editingRule, startTime: timeString });
            } else {
                setEditingRule({ ...editingRule, endTime: timeString });
            }
        }
        setShowTimePicker(false);
    };

    useEffect(() => {
        const fetchLocation = async () => {
            try {
                const res = await getElderlyLocation(caregiverId, elderlyId);
                if (res.latitude && res.longitude) {
                    const newLocation = { latitude: res.latitude, longitude: res.longitude };
                    setLocation(newLocation);
                    
                    // Check timed geofence when location updates
                    if (homeLocation) {
                        await checkTimedGeofence(newLocation);
                    }
                }
            } catch (err) {
                console.error("Error fetching location:", err);
            }
        };

        if (caregiverId && elderlyId) {
            fetchLocation();
            const interval = setInterval(fetchLocation, 30000); // refresh every 30s
            return () => clearInterval(interval);
        }
    }, [caregiverId, elderlyId, homeLocation, safeRadius, timeRules]);

    const { inRule, ruleName } = homeLocation && location ? isWithinTimeRule() : { inRule: false, ruleName: '' };
    const currentDistance = homeLocation && location ? 
        Math.round(calculateDistance(homeLocation.latitude, homeLocation.longitude, location.latitude, location.longitude)) : 0;

    const unacknowledgedCount = locationAlerts.filter(alert => !alert.acknowledged).length;

    return (
        <Box className="flex-1">
            {location ? (
                <>
                    <MapView
                        style={{ flex: 1 }}
                        initialRegion={{
                            latitude: location.latitude,
                            longitude: location.longitude,
                            latitudeDelta: 0.01,
                            longitudeDelta: 0.01,
                        }}
                        onPress={handleMapPress}
                    >
                        {/* Current location marker */}
                        <Marker 
                            coordinate={location} 
                            title="Elderly Current Location"
                            pinColor="red"
                        />
                        
                        {/* Home location marker and safe zone */}
                        {homeLocation && (
                            <>
                                <Marker 
                                    coordinate={homeLocation} 
                                    title="Home Location"
                                    pinColor="green"
                                />
                                <Circle
                                    center={homeLocation}
                                    radius={safeRadius}
                                    strokeColor={inRule ? "rgba(255, 0, 0, 0.8)" : "rgba(0, 150, 0, 0.5)"}
                                    fillColor={inRule ? "rgba(255, 0, 0, 0.1)" : "rgba(0, 150, 0, 0.1)"}
                                    strokeWidth={inRule ? 3 : 2}
                                />
                            </>
                        )}
                    </MapView>
                    
                    {/* Control buttons */}
                   <Box className="p-2.5 bg-white">
                    {/* Row 1 */}
                    <Box className="flex-row mb-2">
                       <Button
                        onPress={() => {
                            handleSetHomeLocation();
                            setActiveButton('setCurrentHome');
                        }}
                        size="sm"
                        className={`flex-1 mr-2 ${activeButton === 'setCurrentHome' ? 'bg-blue-600' : ''}`}
                        variant={activeButton === 'setCurrentHome' ? "solid" : "outline"}
                        >
                        <ButtonText className={activeButton === 'setCurrentHome' ? 'text-white' : ''}>Set Current as Home</ButtonText>
                        </Button>

                        <Button
                        onPress={() => {
                            setIsSettingHome(!isSettingHome);
                            setActiveButton('setHomeOnMap');
                        }}
                        variant={activeButton === 'setHomeOnMap' ? "solid" : "outline"}
                        size="sm"
                        className={`flex-1 ${activeButton === 'setHomeOnMap' ? 'bg-blue-600' : ''}`}
                        >
                        <ButtonText className={activeButton === 'setHomeOnMap' ? 'text-white' : ''}>
                            {isSettingHome ? "Tap Map to Set" : "Set Home on Map"}
                        </ButtonText>
                        </Button>
                    </Box>

                    {/* Row 2 */}
                    <Box className="flex-row">
                       <Button
                        onPress={() => {
                            setShowSettings(true);
                            setActiveButton('settings');
                        }}
                        variant={activeButton === 'settings' ? "solid" : "outline"}
                        size="sm"
                        className={`flex-1 mr-2 ${activeButton === 'settings' ? 'bg-blue-600' : ''}`}
                        >
                        <ButtonText className={activeButton === 'settings' ? 'text-white' : ''}>Settings</ButtonText>
                        </Button>

                        <Button
                        onPress={() => {
                            setShowNotifications(true);
                            setActiveButton('alerts');
                        }}
                        variant={activeButton === 'alerts' ? "solid" : "outline"}
                        size="sm"
                        className={`flex-1 relative ${activeButton === 'alerts' ? 'bg-blue-600' : ''}`}
                        >
                        <ButtonText className={activeButton === 'alerts' ? 'text-white' : ''}>
                            🔔 Alerts {unacknowledgedCount > 0 && `(${unacknowledgedCount})`}
                        </ButtonText>
                </Button>
                    </Box>
                    </Box>


                    {/* Status info */}
                    <Box className={`p-2.5 bg-white border-t border-gray-300 ${inRule ? 'bg-red-50 border-red-300' : ''}`}>
                        <Text className={`text-sm ${inRule ? 'text-red-700 font-semibold' : 'text-gray-600'}`}>
                            {homeLocation 
                                ? `Home set • Safe zone: ${safeRadius}m • ${currentDistance}m from home`
                                : 'No home location set'
                            }
                        </Text>
                        {inRule && (
                            <Text className="text-xs text-red-600 mt-1">
                                🔴 Active monitoring: {ruleName} • Alerts enabled
                            </Text>
                        )}
                        {unacknowledgedCount > 0 && (
                            <Text className="text-xs text-orange-600 mt-1">
                                ⚠️ {unacknowledgedCount} unacknowledged alert{unacknowledgedCount > 1 ? 's' : ''}
                            </Text>
                        )}
                    </Box>

                    {/* Notifications Modal */}
                    <Modal visible={showNotifications} transparent animationType="slide">
                    <Box className="flex-1 bg-black/50 justify-center items-center">
                        <Box className="bg-white rounded-xl w-11/12 max-h-[85%] overflow-hidden">
                        {/* Header */}
                        <Box className="p-5 border-b border-gray-200 flex-row justify-between items-center">
                            <Text className="text-lg font-bold">Location Alerts</Text>
                            <Box className="flex-row space-x-2 ">
                            {locationAlerts.length > 0 && (
                                <Button
                                onPress={clearAllAlerts}
                                variant="outline"
                                size="sm"
                                className="border-red-500 mr-2"
                                >
                                <ButtonText className="text-red-600 ">Clear All</ButtonText>
                                </Button>
                            )}
                            <Button
                                onPress={() => setShowNotifications(false)}
                                variant="outline"
                                size="sm"
                            >
                                <ButtonText>Close</ButtonText>
                            </Button>
                            </Box>
                        </Box>

                        {/* Scrollable Content */}
                        <ScrollView
                            
                            contentContainerStyle={{ paddingBottom: 20 }}
                        >
                            {/* className="p-4" */}
                            {locationAlerts.length === 0 ? (
                            <Box className="items-center justify-center py-10">
                                <Text className="text-gray-500 text-center">
                                No location alerts yet 🎉{'\n'}
                                Alerts will appear here when elderly leaves safe zone during monitored times.
                                </Text>
                            </Box>
                            ) : (
                            locationAlerts.map((alert) => (
                                <Box
                                key={alert.id}
                                className={`p-4 mb-3 rounded-lg border-l-4 ${
                                    alert.acknowledged
                                    ? 'bg-gray-50 border-gray-400'
                                    : 'bg-red-50 border-red-500'
                                }`}
                                >
                                <Box className="flex-row justify-between items-start mb-2">
                                    <Text
                                    className={`font-semibold ${
                                        alert.acknowledged ? 'text-gray-600' : 'text-red-700'
                                    }`}
                                    >
                                    Geofence Violation
                                    </Text>
                                    {!alert.acknowledged && (
                                    <Box className="bg-red-500 rounded-full w-3 h-3" />
                                    )}
                                </Box>

                                <Text className="text-sm text-gray-600 mb-1">
                                    <Text className="font-medium">Time Rule:</Text> {alert.ruleName}
                                </Text>

                                <Text className="text-sm text-gray-600 mb-1">
                                    <Text className="font-medium">Distance:</Text> {alert.distance}m from home (Safe zone: {alert.safeRadius}m)
                                </Text>

                                <Text className="text-xs text-gray-500 mb-3">
                                    {new Date(alert.timestamp).toLocaleString()}
                                </Text>

                                {!alert.acknowledged ? (
                                    <Button
                                    onPress={() => acknowledgeAlert(alert.id)}
                                    size="sm"
                                    className="bg-blue-500"
                                    >
                                    <ButtonText>✓ Acknowledge</ButtonText>
                                    </Button>
                                ) : (
                                    <Text className="text-xs text-green-600">✓ Acknowledged</Text>
                                )}
                                </Box>
                            ))
                            )}
                        </ScrollView>
                        </Box>
                    </Box>
                    </Modal>


                    {/* Main Settings Modal */}
                    <Modal visible={showSettings} transparent animationType="slide">
                        <Box className="flex-1 bg-black/50 justify-center items-center">
                            <Box className="bg-white p-5 rounded-xl w-11/12 max-h-4/5">
                                <ScrollView>
                                    <Text className="text-lg font-bold mb-4">Location Monitoring Settings</Text>
                                    
                                    <Text className="mb-2">Safe Zone Radius: {safeRadius}m</Text>
                                    <Box className="flex-row mb-5 flex-wrap">
                                        {[100, 200, 500, 1000].map((radius) => (
                                            <Button
                                                key={radius}
                                                onPress={() => setSafeRadius(radius)}
                                                variant={safeRadius === radius ? "solid" : "outline"}
                                                size="sm"
                                                className={`mr-2 mb-2 ${safeRadius === radius ? 'bg-black' : ''}`}
                                            >
                                                <ButtonText className={`${safeRadius === radius ? 'text-white' : ''}`}>{radius}m</ButtonText>
                                            </Button>
                                        ))}
                                    </Box>

                                    <Text className="text-lg font-semibold mb-3 mt-4">Time Rules</Text>
                                    {timeRules.map((rule) => (
                                        <Box key={rule.id} className="flex-row items-center p-2.5 bg-gray-50 rounded-lg mb-2">
                                            <Box className="flex-1">
                                                <Text className="font-medium">{rule.name}</Text>
                                                <Text className="text-sm text-gray-600">
                                                    {rule.startTime} - {rule.endTime}
                                                </Text>
                                            </Box>
                                            <Switch
                                                value={rule.isActive}
                                                onValueChange={(value) => {
                                                    setTimeRules(prev =>
                                                        prev.map(r => r.id === rule.id ? {...r, isActive: value} : r)
                                                    );
                                                }}
                                            />
                                            
                                        </Box>
                                    ))}

                                    <Box className="flex-row justify-end mt-5">
                                        <Button onPress={() => {
                                            saveSettings();
                                            setShowSettings(false);
                                        }} className="mr-2">
                                            <ButtonText>Save</ButtonText>
                                        </Button>
                                        <Button onPress={() => setShowSettings(false)} variant="outline">
                                            <ButtonText>Cancel</ButtonText>
                                        </Button>
                                    </Box>
                                </ScrollView>
                            </Box>
                        </Box>
                    </Modal>

                    {/* Time Rule Edit Modal */}
                    <Modal visible={showTimeSettings} transparent animationType="slide">
                        <Box className="flex-1 bg-black/50 justify-center items-center">
                            <Box className="bg-white p-5 rounded-xl w-4/5">
                                {editingRule && (
                                    <>
                                        <Text className="text-lg font-bold mb-4">Edit Time Rule</Text>
                                        
                                        <Text className="mb-2">Rule Name:</Text>
                                        <Input className="mb-4">
                                            <InputField
                                                value={editingRule.name}
                                                onChangeText={(text) => setEditingRule({...editingRule, name: text})}
                                                placeholder="Rule name"
                                            />
                                        </Input>

                                        <Box className="flex-row justify-between mb-5">
                                            <Box className="flex-1 mx-1">
                                                <Text className="mb-2">Start Time:</Text>
                                                <Button 
                                                    onPress={() => {
                                                        setTimePickerType('start');
                                                        setShowTimePicker(true);
                                                    }}
                                                    variant="outline"
                                                >
                                                    <ButtonText>{editingRule.startTime}</ButtonText>
                                                </Button>
                                            </Box>
                                            
                                            <Box className="flex-1 mx-1">
                                                <Text className="mb-2">End Time:</Text>
                                                <Button 
                                                    onPress={() => {
                                                        setTimePickerType('end');
                                                        setShowTimePicker(true);
                                                    }}
                                                    variant="outline"
                                                >
                                                    <ButtonText>{editingRule.endTime}</ButtonText>
                                                </Button>
                                            </Box>
                                        </Box>

                                        <Box className="flex-row items-center justify-between mb-5">
                                            <Text>Active:</Text>
                                            <Switch
                                                value={editingRule.isActive}
                                                onValueChange={(value) => setEditingRule({...editingRule, isActive: value})}
                                            />
                                        </Box>

                                        <Box className="flex-row justify-end">
                                            <Button onPress={handleSaveRule} className="mr-2">
                                                <ButtonText>Save</ButtonText>
                                            </Button>
                                            <Button onPress={() => {
                                                setShowTimeSettings(false);
                                                setEditingRule(null);
                                            }} variant="outline">
                                                <ButtonText>Cancel</ButtonText>
                                            </Button>
                                        </Box>
                                    </>
                                )}
                            </Box>
                        </Box>
                    </Modal>

                    {/* Time Picker */}
                    {showTimePicker && editingRule && (
                        <DateTimePicker
                            value={new Date()}
                            mode="time"
                            is24Hour={true}
                            display="default"
                            onChange={handleTimeChange}
                        />
                    )}
                </>
            ) : (
                <Text className="text-center mt-4">Loading elderly location...</Text>
            )}
        </Box>
    );
}