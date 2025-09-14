import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { useEffect, useState } from "react";
import { Fab } from "@/components/ui/fab";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator, ActionsheetDragIndicatorWrapper, ActionsheetItem } from "@/components/ui/actionsheet";
import { CheckIcon, CloseIcon, Icon } from "@/components/ui/icon";
import { useAuth } from "@/src/navigations/AuthContext";
import { addReminder, deleteReminder, fetchUserProfile, getReminders,markReminderAsComplete } from "@/src/services/api";
import { Modal, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { Input, InputField } from "@/components/ui/input";
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from "@/components/ui/checkbox";
import { Heading } from "@/components/ui/heading";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { Platform ,Alert} from "react-native";
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export default function Reminder() {
 
    const { authData } = useAuth(); 
    const [elderlyId, setElderlyId] = useState(authData._id);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [reminders, setReminders] = useState([]);
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formType, setFormType] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        time: "",
        date: "",
        repeat: true,
        notifyBeforeMinutes: 0,
        isActive: true,
        daysOfWeek: [],
    });
    const [date, setDate] = useState(new Date());
    const [time, setTime] = useState(new Date());
    const [showDate, setShowDate] = useState(false);
    const [showTime, setShowTime] = useState(false);

    const [notificationPermission, setNotificationPermission] = useState(false);

    const setupNotifications = async () => {
    try {
        const hasPermission = await registerForPushNotificationsAsync();
        setNotificationPermission(hasPermission);

        await Notifications.setNotificationCategoryAsync(
            'reminder_actions', 
            [
                {
                    identifier: 'complete',
                    buttonTitle: '✓ Mark Complete',
                    options: {
                        isDestructive: false,
                        isAuthenticationRequired: false,
                    },
                },
                {
                    identifier: 'snooze',
                    buttonTitle: '⏰ Snooze 5min',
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

        const notificationListener = Notifications.addNotificationReceivedListener(
            (notification) => {
                console.log('Notification received:', notification);
            }
        );

        const responseListener = Notifications.addNotificationResponseReceivedListener(
            (response) => {
                console.log('Notification tapped:', response);
                handleNotificationResponse(response);
            }
        );

        return () => {
            notificationListener.remove();
            responseListener.remove();
        };
    } catch (error) {
        console.error('Error setting up notifications:', error);
    }
};

const handleNotificationResponse = async (response) => {
    const { actionIdentifier, notification } = response;
    const { reminderId, type, name } = notification.request.content.data;

    console.log('Action:', actionIdentifier, 'for reminder:', name);

    switch (actionIdentifier) {
        case 'complete':
            await markReminderComplete(reminderId, name);
            break;
        case 'snooze':
            await snoozeReminder(reminderId, name, 5); 
            break;
        case 'default': 
            Alert.alert('Reminder', `${name} - Tap to manage this reminder`);
            break;
    }
};

const markReminderComplete = async (reminderId, reminderName) => {
    try {
        const updated = await markReminderAsComplete(reminderId);

        console.log(`✅ Marked ${reminderName} as complete at ${new Date()}`);
        console.log("Updated reminder from server:", updated);
        
        
        console.log(`Marked ${reminderName} as complete at ${new Date()}`);
 
        await Notifications.scheduleNotificationAsync({
            content: {
                title: "✅ Task Completed!",
                body: `Great job! You completed: ${reminderName}`,
                data: { type: 'completion' },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: 1,
            },
        });
        return updated; 
        
    } catch (error) {
        console.error('Error marking reminder complete:', error);
    }
};


const snoozeReminder = async (reminderId, reminderName, minutes) => {
    try {
        const snoozeTime = new Date();
        snoozeTime.setMinutes(snoozeTime.getMinutes() + minutes);
        await Notifications.scheduleNotificationAsync({
            content: {
                title: "🔔 Snoozed Reminder",
                body: `${reminderName} (Snoozed)`,
                data: {
                    reminderId,
                    type: 'snoozed',
                    name: reminderName,
                },
                categoryIdentifier: 'reminder_actions',
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: snoozeTime,
            },
            identifier: `reminder-${reminderId}-snooze-${Date.now()}`,
        });
        
        console.log(`Snoozed ${reminderName} for ${minutes} minutes`);
        
        Alert.alert('Snoozed', `${reminderName} will remind you again in ${minutes} minutes`);
        
    } catch (error) {
        console.error('Error snoozing reminder:', error);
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
                Alert.alert('Permission Required', 'Please enable notifications to receive reminders');
                return false;
            }

            return true;
        } catch (error) {
            console.error('Error registering for notifications:', error);
            return false;
        }
    };


    const calculateNotificationTime = (reminderTime, reminderDate, notifyBeforeMinutes = 0) => {
    try {
        let targetDate;

        if (reminderDate) {
            targetDate = new Date(reminderDate);
        } else {
            targetDate = new Date();
        }

        let timeStr = reminderTime.trim();
        let hour24, minutes;
        
        const isPM = timeStr.toLowerCase().includes('pm');
        const isAM = timeStr.toLowerCase().includes('am');
        
        timeStr = timeStr.replace(/\s*(AM|PM)\s*/i, '');
        
        const timeParts = timeStr.split(':');
        if (timeParts.length !== 2) {
            throw new Error('Invalid time format');
        }
        
        hour24 = parseInt(timeParts[0]);
        minutes = parseInt(timeParts[1]);
        
        if (isPM && hour24 !== 12) {
            hour24 += 12;
        } else if (isAM && hour24 === 12) {
            hour24 = 0;
        }
        
        if (isNaN(hour24) || isNaN(minutes) || hour24 < 0 || hour24 > 23 || minutes < 0 || minutes > 59) {
            throw new Error('Invalid time values');
        }

        targetDate.setHours(hour24, minutes, 0, 0);
        
        targetDate.setMinutes(targetDate.getMinutes() - notifyBeforeMinutes);

        return targetDate;
    } catch (error) {
        console.error('Error calculating notification time:', error);
        return null;
    }
};

    const scheduleReminderNotification = async (reminder) => {
        if (!notificationPermission) {return;}

        try {
            const notificationTime = calculateNotificationTime(reminder.time, reminder.date, reminder.notifyBeforeMinutes);

            if (!notificationTime) {return;}

            const now = new Date();
            
            if (reminder.type === 'appointment') {
                if (notificationTime > now) {
                    await Notifications.scheduleNotificationAsync({
                        content: {
                            title: `${getNotificationTitle(reminder.type)} Reminder`,
                            body: `${reminder.name}${reminder.notifyBeforeMinutes > 0 ? ` in ${reminder.notifyBeforeMinutes} minutes` : ''}`,
                            data: {reminderId: reminder._id, type: reminder.type, name: reminder.name},
                            sound: 'default',
                            categoryIdentifier: 'reminder_actions', 
                        },
                        trigger: {
                            type: Notifications.SchedulableTriggerInputTypes.DATE,
                            date: notificationTime,
                        },
                        identifier: `reminder-${reminder._id}`,
                    });
                }
            } else {
                if (reminder.daysOfWeek && reminder.daysOfWeek.length > 0) {
                    for (const day of reminder.daysOfWeek) {
                        const weekday = getDayOfWeekNumber(day);
                        
                        const nextOccurrence = getNextOccurrence(weekday, notificationTime);
                        
                        if (nextOccurrence > now) {
                            await Notifications.scheduleNotificationAsync({
                                content: {
                                    title: `${getNotificationTitle(reminder.type)} Reminder`,
                                    body: `${reminder.name}${reminder.notifyBeforeMinutes > 0 ? ` in ${reminder.notifyBeforeMinutes} minutes` : ''}`,
                                    data: { reminderId: reminder._id, type: reminder.type, name: reminder.name },
                                    sound: 'default',
                                    categoryIdentifier: 'reminder_actions',
                                },
                                trigger: {
                                    type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
                                    weekday,
                                    hour: nextOccurrence.getHours(),
                                    minute: nextOccurrence.getMinutes(),
                                },
                                identifier: `reminder-${reminder._id}-${day}`,
                            });
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error scheduling notification:', error);
        }
    };

    const getNotificationTitle = (type) => {
        switch (type) {
            case 'medication': return '💊 Medication';
            case 'appointment': return '📅 Appointment';
            case 'habit': return '🌙 Habit';
            default: return 'Reminder';
        }
    };

    const getDayOfWeekNumber = (day) => {
        const dayMap = {
            'Sun': 1, 'Mon': 2, 'Tue': 3, 'Wed': 4,
            'Thu': 5, 'Fri': 6, 'Sat': 7
        };
        return dayMap[day] || 1;
    };

    const getNextOccurrence = (weekday, targetTime) => {
        const now = new Date();
        const target = new Date(targetTime);
        const daysUntilTarget = (weekday - 1 - now.getDay() + 7) % 7;
        
        target.setDate(now.getDate() + daysUntilTarget);
        
        if (daysUntilTarget === 0 && target <= now) {
            target.setDate(target.getDate() + 7);
        }
        
        return target;
    };

    const cancelReminderNotifications = async (reminderId) => {
        try {
            const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
            
            for (const notification of scheduledNotifications) {
                if (notification.identifier.startsWith(`reminder-${reminderId}`)) {
                    await Notifications.cancelScheduledNotificationAsync(notification.identifier);
                }
            }
            
            console.log(`Cancelled notifications for reminder ${reminderId}`);
        } catch (error) {
            console.error('Error cancelling notifications:', error);
        }
    };

    const getWeekDates = () => {
        const today = new Date();
        const start = new Date(today);
        start.setDate(today.getDate() - 3); 
        return Array.from({ length: 7 }).map((_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            return d;
        });
    };

    const weekDates = getWeekDates();

    const handleOpenForm = (type) => {
        setFormType(type);
        setIsSheetOpen(false); 
        setIsFormOpen(true);  

        setFormData({
            name: "",
            description: "",
            time: "",
            date: "",
            repeat: true,
            notifyBeforeMinutes: 0,
            isActive: true,
            daysOfWeek: type === "appointment" ? [] : [],
        });
    };

    const handleConfirm = async () => {
        if (!formData.name.trim()) {
            Alert.alert('Error', 'Please enter a reminder name');
            return;
        }
        if (!formData.time) {
            Alert.alert('Error', 'Please select a time');
            return;
        }
        if (formType === "appointment" && !date) {
            Alert.alert('Error', 'Please select a date for the appointment');
            return;
        }
        if ((formType === "medication" || formType === "habit") && (!formData.daysOfWeek || formData.daysOfWeek.length === 0)) {
            Alert.alert('Error', 'Please select at least one day for recurring reminders');
            return;
        }

        let newReminder = {
            elderlyId,
            type: formType,
            name: formData.name,
            description: formData.description,
            time: formData.time,
            repeat: formData.repeat,
            notifyBeforeMinutes: formData.notifyBeforeMinutes,
            isActive: formData.isActive,
            date: null,
            daysOfWeek: [],
        };

        if (formType === "appointment") {
            newReminder.date = date.toISOString();
        } else {
            newReminder.daysOfWeek = formData.daysOfWeek;
        }

        try {
            const res = await addReminder(newReminder);
            
            if (res && res._id) {
                await scheduleReminderNotification({ ...newReminder, _id: res._id });
            }
            
            await fetchReminders();
            
            setIsFormOpen(false);
            
            Alert.alert('Success', `${formType} reminder created and notification scheduled!`);
            
        } catch (error) {
            console.error('Error creating reminder:', error);
            Alert.alert('Error', 'Failed to create reminder. Please try again.');
        }
    };

    const fetchReminders = async () => {
    try {
        const user = await fetchUserProfile(authData._id);
        let targetElderlyId = elderlyId; 
        
        if (user.role === "caregiver") {
            if (user.extraData?.assignedElderly?.length > 0) {
                targetElderlyId = user.extraData.assignedElderly[0]._id;
                setElderlyId(targetElderlyId); 
            } else {
                console.warn("Caregiver has no assigned elderly");
                setReminders([]);
                return;
            }
        } else if (user.role === "elderly") {
            console.log("Elderly user detected:", user);
            targetElderlyId = user.extraData._id;
            setElderlyId(targetElderlyId);
        }
        
        console.log("Fetching reminders for elderlyId:", targetElderlyId);
        
        const data = await getReminders(targetElderlyId);
        console.log("Fetched reminders:", data); 
        setReminders(data || []); 
        
    } catch (error) {
        console.error('Error fetching reminders:', error);
        setReminders([]); 
    }
};

    useEffect(() => {
        setupNotifications();
        fetchReminders();
    }, [authData._id]); 

    const handleDeleteReminder = async (id) => {
        try {

            await cancelReminderNotifications(id);
            
            await deleteReminder(id);
            
            setReminders((prev) => prev.filter((r) => r._id !== id));
            
            Alert.alert('Success', 'Reminder and notifications deleted');
        } catch (error) {
            console.error('Error deleting reminder:', error);
            Alert.alert('Error', 'Failed to delete reminder');
        }
    };

    const testNotification = async () => {
        if (!notificationPermission) {
            Alert.alert('Error', 'Notifications not enabled');
            return;
        }

        await Notifications.scheduleNotificationAsync({
            content: {
                title: "Test Reminder 🧪",
                body: 'This is a test notification to check if reminders work!',
                data: { test: true },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: 2,
            },
        });

        Alert.alert('Test Sent', 'Test notification will appear in 2 seconds');
    };

    return (
        <Box className="flex-1 bg-gray-50">
            {!notificationPermission && (
                <Box className="bg-yellow-100 p-2 mx-4 mt-2 rounded-lg">
                    <Text className="text-yellow-800 text-sm text-center">
                        ⚠️ Enable notifications to receive reminders
                    </Text>
                </Box>
            )}

 
            <HStack className="justify-around p-4 bg-white shadow-md">
                {weekDates.map((date, idx) => (
                    <Button
                        key={idx}
                        variant={selectedDate.toDateString() === date.toDateString() ? "solid" : "outline"}
                        className={`rounded-xl px-3 py-2 ${selectedDate.toDateString() === date.toDateString() ? 'bg-black text-white' : 'bg-white text-black'}`}
                        onPress={() => setSelectedDate(date)}
                    >
                        <ButtonText className={`text-center ${selectedDate.toDateString() === date.toDateString() ? 'text-white' : 'text-black'}`}>
                            {date.getDate()}/{date.getMonth() + 1}
                        </ButtonText>
                    </Button>
                ))}
            </HStack>

            <VStack space="md" className="p-4">
                {reminders
                    .filter((r) => {
                        if (r.type === "appointment" && r.date) {
                            return new Date(r.date).toDateString() === selectedDate.toDateString();
                        }
                        if ((r.type === "medication" || r.type === "habit") && r.daysOfWeek?.length) {
                            const weekday = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][selectedDate.getDay()];
                            return r.daysOfWeek.includes(weekday);
                        }
                        return false;
                    })
                    .map((rem) => {
                        let iconName = "calendar-outline";
                        if (rem.type === "medication") iconName = "medkit-outline";
                        if (rem.type === "habit") iconName = "repeat-outline";

                        return (
                            <Box
                                key={rem._id}
                                className="bg-white p-4 rounded-2xl shadow-sm flex-row items-center justify-between"
                            >
                                <HStack className="space-3 alignItems">
                                    <Ionicons name={iconName} size={28} color="#4B5563" className="mr-3" />
                                    <VStack>
                                        <Text className="font-semibold">{rem.name}</Text>
                                        <Text className="text-gray-500 text-sm">{rem.description}</Text>
                                        <Text className="text-gray-400 text-xs">{rem.time || "No time set"}</Text>
                                        {rem.notifyBeforeMinutes > 0 && (
                                            <Text className="text-blue-500 text-xs">
                                                🔔 {rem.notifyBeforeMinutes}min before
                                            </Text>
                                        )}
                                    </VStack>
                                </HStack>

                                <Button
                                    size="sm"
                                    variant="outline"
                                    onPress={() => handleDeleteReminder(rem._id)}
                                >
                                    <ButtonText>Delete</ButtonText>
                                </Button>
                            </Box>
                        );
                    })}

                {reminders.filter((r) => {
                    if (r.type === "appointment" && r.date) {
                        return new Date(r.date).toDateString() === selectedDate.toDateString();
                    }
                    if ((r.type === "medication" || r.type === "habit") && r.daysOfWeek?.length) {
                        const weekday = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][selectedDate.getDay()];
                        return r.daysOfWeek.includes(weekday);
                    }
                    return false;
                }).length === 0 && (
                    <Text className="text-gray-400 text-center mt-8">
                        No reminders for this day
                    </Text>
                )}
            </VStack>

            {/* Your existing FAB and modals remain the same */}
            <Fab
                placement="bottom right"
                size="lg"
                className="rounded-full shadow-lg bg-black"
                onPress={() => setIsSheetOpen(true)}
            >
                <Ionicons name="add" size={28} color="white" />
            </Fab>

            {/* Optional: Test notification button for debugging */}
            {/*{__DEV__ && (
                <Button
                    className="absolute bottom-20 left-4"
                    size="sm"
                    variant="outline"
                    onPress={testNotification}
                >
                    <ButtonText>Test 🧪</ButtonText>
                </Button>
            )}*/}

        <Actionsheet isOpen={isSheetOpen} onClose={() => setIsSheetOpen(false)}>
            <ActionsheetBackdrop />
            <ActionsheetContent className="bg-white ">
            <ActionsheetDragIndicatorWrapper>
                <ActionsheetDragIndicator />
            </ActionsheetDragIndicatorWrapper>
            <ActionsheetItem onPress={() => handleOpenForm("medication")}>
                <Ionicons name="medkit-outline" size={22} color="blue" />
                <Text>Medication</Text>
            </ActionsheetItem>
            <ActionsheetItem onPress={() => handleOpenForm("appointment")}>
                <Ionicons name="calendar-outline" size={22} color="blue" />
                <Text>Appointment</Text>
            </ActionsheetItem>
            <ActionsheetItem onPress={() => handleOpenForm("habit")}>
                <Ionicons name="moon-outline" size={22} color="blue" />
                <Text>Habit </Text>
            </ActionsheetItem>
            </ActionsheetContent>
        </Actionsheet>

        <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} >
            <ModalContent className="400px bg-white">
            <ModalCloseButton />
            <ModalHeader>
                <Heading size="md" className="text-typography-950">
                    Add {formType} Reminder
                </Heading>
                <ModalCloseButton>
                <Icon
                as={CloseIcon}
                size="md"
                className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                />
            </ModalCloseButton>
            </ModalHeader>
            
            <ModalBody>
                <Text>Task:</Text>
                <Input className="mb-2">
                    <InputField
                        placeholder="Name"
                        value={formData.name}
                        onChangeText={(val) => setFormData({ ...formData, name: val })}
                    />
                </Input>
                <Text>Description:</Text>
                <Input className="mb-2">
                    <InputField
                        placeholder="Description"
                        value={formData.description}
                        onChangeText={(val) => setFormData({ ...formData, description: val })}
                    />
                </Input>
                <Text>Time:</Text>
                <Input className="mb-2">
                    <InputField
                    placeholder="Select Time"
                    value={time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    editable={false} 
                    onPressIn={() => {setShowTime(true)
                        setFormData({ ...formData, time: time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }); 
                    }} 
                    />
                    </Input>

                {(formType === "medication" || formType === "habit") && (
  <>
                <Text className="mb-2">Select Days:</Text>
                <HStack className="space-2 flex-wrap">
                {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((day) => {
                    const isSelected = formData.daysOfWeek?.includes(day);

                    return (
                    <Button
                        key={day}
                        variant={isSelected ? "solid" : "outline"}
                        className={`m-1 rounded-xl ${isSelected ? 'bg-black text-white' : 'bg-white'}`}
                        onPress={() => {
                        let updated = [...(formData.daysOfWeek || [])];
                        if (isSelected) {
                            updated = updated.filter((d) => d !== day);
                        } else {
                            updated.push(day);
                        }
                        setFormData({ ...formData, daysOfWeek: updated });
                        }}
                    >
                        <ButtonText className={` ${isSelected ? 'text-white' : 'text-black'}`}>{day}</ButtonText>
                    </Button>
                    );
                })}
                </HStack>
            </>
            )}

                {showTime && (
                    <DateTimePickerModal
                        isVisible={showTime}
                        mode="time"
                        date={time}
                        onConfirm={(selectedTime) => {
                            setShowTime(false);

                            const formattedTime = selectedTime.toLocaleTimeString([], { 
                            hour: "2-digit", 
                            minute: "2-digit" 
                            });

                            setFormData({ ...formData, time: formattedTime }); 
                            setTime(selectedTime); 
                        }}
                        onCancel={() => setShowTime(false)}
                        pickerContainerStyleIOS={{
                            alignItems: "center", 
                        }}
                    />
                )}
                
                {formType === "appointment" && (
                    <>
                    <Text>Date: </Text>
                    <Input className="mb-2">
                        <InputField
                        placeholder="Select Date"
                        value={date.toDateString()}
                        editable={false} 
                        onPressIn={() => {setShowDate(true)
                        }}
                    />
                </Input>
                    </>
                )
                }
                {showDate && (
                    <DateTimePickerModal
                        isVisible={showDate}
                        mode="date"
                        date={date}
                        display={Platform.OS === "ios" ? "inline" : "spinner"}
                        onConfirm={(selectedDate) => {
                        console.log("Confirm clicked:", selectedDate); 
                        setShowDate(false);
                        setDate(selectedDate);

                        setFormData(prev => ({
                            ...prev,
                            date: selectedDate.toISOString(),
                        }));
                        }}
                        onCancel={() => setShowDate(false)}
                        pickerContainerStyleIOS={{
                            alignItems: "center", 
                        }}
                    />
                    )}
                
            </ModalBody>
            <ModalFooter>
                <Button variant="solid" onPress={handleConfirm} className="bg-black rounded-xl">
                    <ButtonText className="text-white">
                        Confirm
                    </ButtonText>
                </Button>
                
            </ModalFooter>
            </ModalContent>
        </Modal>
        </Box>
    );
    }