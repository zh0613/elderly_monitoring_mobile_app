import React, { use, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { Box } from "@/components/ui/box";
import { Input, InputField } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { Button, ButtonText } from "@/components/ui/button";
import { useAuth } from "@/src/navigations/AuthContext";
import { fetchUserProfile, getPendingInvites, updateLocationFunction, updateUserProfile } from "@/src/services/api";
import { BaseUser } from "@/src/model/Caregiver";
import { VStack } from "@/components/ui/vstack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ChevronDownIcon } from "@/components/ui/icon";
import { Select, SelectBackdrop, SelectContent, SelectDragIndicator, SelectDragIndicatorWrapper, SelectIcon, SelectInput, SelectItem, SelectPortal, SelectTrigger } from "@/components/ui/select";
import { HStack } from "@/components/ui/hstack";
import { Toast, ToastDescription, ToastTitle, useToast } from "@/components/ui/toast";
import * as Clipboard from "expo-clipboard";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {LinkStackParamList} from "@/src/navigations/CaregiverTabs";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { RootStackParamList } from "@/src/model/Root";
import { Switch, Alert } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";

type ReactScreenNavProp = NativeStackNavigationProp<LinkStackParamList, 'Settings'>;

export default function Settings() {
    const navigation = useNavigation<ReactScreenNavProp>();
    const { authData } = useAuth(); 
    const [profile, setProfile] = useState<BaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [userData,setUserData] = useState<BaseUser | null>(null);
    const {logout} = useAuth();
    const toast = useToast()
    const [pendingInvites, setPendingInvites] = useState<number>(0);
    const navigation2 = useNavigation<NavigationProp<RootStackParamList>>();
    const [enabled, setEnabled] = useState(true);
 const validateEmail = (email: string): string => {
        if (!email.trim()) return "Email is required";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return "Please enter a valid email address";
        return "";
    };

    const validateFullName = (name: string): string => {
        if (!name.trim()) return "Full name is required";
        if (name.trim().length < 2) return "Full name must be at least 2 characters";
        if (name.trim().length > 50) return "Full name must be less than 50 characters";
        const nameRegex = /^[a-zA-Z\s]+$/;
        if (!nameRegex.test(name)) return "Full name can only contain letters and spaces";
        return "";
    };

    const validatePhone = (phone: string): string => {
        if (!phone.trim()) return "Phone number is required";

        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length < 10) return "Phone number must be at least 10 digits";
        if (cleanPhone.length > 15) return "Phone number must be less than 16 digits";
        return "";
    };

    const validateDateOfBirth = (date: string): string => {
        if (!date.trim()) return "Date of birth is required";
        
        const dateRegex = /^(\d{4}[-/]\d{1,2}[-/]\d{1,2})|(\d{1,2}[/-]\d{1,2}[/-]\d{4})$/;
        if (!dateRegex.test(date)) return "Please enter a valid date (YYYY-MM-DD or MM/DD/YYYY)";
        
        const parsedDate = new Date(date);
        if (isNaN(parsedDate.getTime())) return "Please enter a valid date";
        
        const today = new Date();
        if (parsedDate > today) return "Date of birth cannot be in the future";
        
        const minDate = new Date();
        minDate.setFullYear(today.getFullYear() - 150);
        if (parsedDate < minDate) return "Please enter a valid date of birth";
        
        return "";
    };

    const validateGender = (gender: string): string => {
        if (!gender) return "Please select a gender";
        if (!["male", "female"].includes(gender.toLowerCase())) return "Please select a valid gender";
        return "";
    };


    const validateField = (field: string, value: string): string => {
        switch (field) {
            case "fullname":
                return validateFullName(value);
            case "email":
                return validateEmail(value);
            case "phone":
                return validatePhone(value);
            case "dateOfBirth":
                return validateDateOfBirth(value);
            case "gender":
                return validateGender(value);
            default:
                return "";
        }
    };


    const validateAllFields = (): boolean => {
        const newErrors: Record<string, string> = {};
        
        if (profile) {
            newErrors.username = validateField("fullname", profile.username || "");
            newErrors.email = validateField("email", profile.email || "");
            newErrors.phone = validateField("phone", profile.phone || "");
            newErrors.dateOfBirth = validateField("dateOfBirth", profile.dateOfBirth || "");
            newErrors.gender = validateField("gender", profile.gender || "");
        }

    
        Object.keys(newErrors).forEach(key => {
            if (!newErrors[key]) delete newErrors[key];
        });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleLogout = async () => {
        Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Logout",
                    style: "destructive",
                    onPress: async () => {
                        await AsyncStorage.removeItem("authToken");
                        await AsyncStorage.removeItem("rememberedEmail");
                        await AsyncStorage.removeItem("userId");
                        
                        await logout();
                        if (!authData) {
                            navigation2.reset({
                                index: 0,
                                routes: [{ name: "Login" }],
                            });
                        }
                    }
                }
            ]
        );
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetchUserProfile(authData._id);
                setUserData(res);
                setProfile(res);  
                console.log("Fetched profile:", res);
            } catch (err) {
                console.error("Failed to fetch profile:", err);
            } finally {
                setLoading(false);
            }
        };
        console.log("Caregiver ID:");
        fetchProfile();
    }, [authData]);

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
    }, [userData?._id]);

    const handleInputChange = (field: string, value: string) => {
        setProfile((prev) => ({ ...prev, [field]: value }));
       const fieldError = validateField(field, value);
        setErrors(prev => ({
            ...prev,
            [field]: fieldError
        }));
    };

    const renderInput = (field: string, label: string, placeholder: string, icon?: string) => (
        <VStack className="mb-4" key={field}>
            <Text className="text-sm font-semibold text-gray-700 mb-2">{label}</Text>
            <Box className="relative">
                <Input 
                    variant="outline" 
                    className={`bg-white border-2 rounded-xl shadow-sm ${errors[field] ? 'border-red-500' : 'border-gray-200'}`}
                >
                    <InputField
                        className=""
                        placeholder={placeholder}
                        value={profile?.[field] || ''}
                        onChangeText={(text) => handleInputChange(field, text)}
                    />
                </Input>
                {icon && (
                    <Box className="absolute right-4 top-1/2 -translate-y-1/2">
                        <Ionicons name={icon} size={20} color="#9CA3AF" />
                    </Box>
                )}
            </Box>
            {errors[field] && (
                <Text className="text-red-500 text-sm mt-1 ml-1">
                    <Ionicons name="alert-circle" size={14} color="#EF4444" /> {errors[field]}
                </Text>
            )}
        </VStack>
    );

    const handleUpdate = async () => {
        try {
            setUpdating(true);
            await updateUserProfile(profile);
            toast.show({
                placement: "top",
                render: ({ id }) => (
                    <Toast nativeID={id} className="bg-green-500 px-4 py-3 rounded-xl mx-4 mt-10">
                        <ToastTitle className="text-white font-semibold">Success!</ToastTitle>
                        <ToastDescription className="text-white">Profile updated successfully</ToastDescription>
                    </Toast>
                ),
            });
        } catch (error) {
            toast.show({
                placement: "top",
                render: ({ id }) => (
                    <Toast nativeID={id} className="bg-red-500 px-4 py-3 rounded-xl mx-4 mt-10">
                        <ToastTitle className="text-white font-semibold">Error!</ToastTitle>
                        <ToastDescription className="text-white">Failed to update profile</ToastDescription>
                    </Toast>
                ),
            });
        } finally {
            setUpdating(false);
        }
    };

    const handleToggle = async (value: boolean) => {
        setEnabled(value);
        try {
            console.log(authData._id);
            const updated = await updateLocationFunction(authData._id, value);
        } catch (err) {
            console.error("Failed to update location function:", err);
            setEnabled(!value); 
        }
    };

    if (!userData) {
        return (
            <Box className="flex-1 justify-center items-center bg-gray-50">
                <Box className="bg-white rounded-full p-4 mb-4 shadow-md">
                    <Ionicons name="person" size={40} color="#6B7280" />
                </Box>
                <Text className="text-gray-600 text-lg">Loading profile...</Text>
            </Box>
        );
    }

    return (
        <Box className="flex-1 bg-gray-50">
            {/* Header */}
            {/* <Box className="bg-white pt-12 pb-6 px-6 shadow-sm">
                <HStack className="items-center justify-between mb-4">
                    <VStack>
                        <Text className="text-2xl font-bold text-gray-900">Settings</Text>
                        <Text className="text-gray-500">Manage your profile and preferences</Text>
                    </VStack>
                    <Box className="bg-blue-100 rounded-full p-3">
                        <Ionicons name="settings" size={24} color="#3B82F6" />
                    </Box>
                </HStack>
            </Box> */}

            <ScrollView 
                className="flex-1 px-6"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
            >
                {/* Profile Card */}
                <Card className="bg-white rounded-2xl p-6 mt-6 shadow-sm border-0">
                    <HStack className="items-center mb-6">
                        <Box className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-full p-4 mr-4">
                            <Ionicons name="person" size={32} color="black" />
                        </Box>
                        <VStack className="flex-1">
                            <Text className="text-xl font-bold text-gray-900">{userData.username || "User"}</Text>
                            <Text className="text-gray-500 capitalize">{userData.role || "Role"}</Text>
                            <Text className="text-sm text-blue-600">{userData.email}</Text>
                        </VStack>
                    </HStack>
                    
                    <Divider className="my-4" />

                    {/* Form Fields */}
                    <VStack className="space-y-2">
                        {renderInput("fullname", "Full Name", "Enter your full name", "person-outline")}
                        {renderInput("email", "Email Address", "Enter your email address", "mail-outline")}
                        {renderInput("phone", "Phone Number", "Enter your phone number", "call-outline")}
                        {renderInput("dateOfBirth", "Date of Birth", "Enter your date of birth", "calendar-outline")}

                        {/* Gender Select */}
                        <VStack className="mb-4">
                            <Text className="text-sm font-semibold text-gray-700 mb-2">Gender</Text>
                            <Select
                                selectedValue={profile?.gender}  
                                onValueChange={(value: "male" | "female") => handleInputChange("gender", value)}
                            >
                                <SelectTrigger
                                    variant="outline"
                                    size="md"
                                    className="flex items-center justify-between bg-white border-2 border-gray-200 rounded-xl shadow-sm"
                                >
                                    <SelectInput
                                    placeholder="Select Gender"
                                    className="text-base text-gray-700"
                                    />


                                    <SelectIcon as={ChevronDownIcon} className="ml-2 text-gray-500" />
                                </SelectTrigger>
                                <SelectPortal>
                                    <SelectBackdrop />
                                    <SelectContent className="bg-white rounded-xl">
                                        <SelectDragIndicatorWrapper>
                                            <SelectDragIndicator />
                                        </SelectDragIndicatorWrapper>
                                        <SelectItem label="Male" value="male" />
                                        <SelectItem label="Female" value="female" />
                                    </SelectContent>
                                </SelectPortal>
                            </Select>
                        </VStack>
                    </VStack>
                </Card>

                {/* Location Sharing Card (for elderly) */}
                {authData.role === "elderly" && (
                    <Card className="bg-white rounded-2xl p-6 mt-4 shadow-sm border-0">
                        <HStack className="items-center justify-between">
                            <HStack className="items-center flex-1">
                                <Box className="bg-green-100 rounded-full p-3 mr-4">
                                    <Ionicons name="location" size={24} color="#10B981" />
                                </Box>
                                <VStack className="flex-1">
                                    <Text className="text-lg font-semibold text-gray-900">Share Location</Text>
                                    <Text className="text-gray-500 text-sm">Allow caregivers to track your location</Text>
                                </VStack>
                            </HStack>
                            <Switch
                                value={enabled}
                                onValueChange={handleToggle}
                                trackColor={{ false: "#D1D5DB", true: "#3B82F6" }}
                                thumbColor={enabled ? "#FFFFFF" : "#F3F4F6"}
                                ios_backgroundColor="#D1D5DB"
                            />
                        </HStack>
                    </Card>
                )}

                {/* Actions Card */}
                <Card className="bg-white rounded-2xl p-6 mt-4 shadow-sm border-0">
                    <VStack className="space-y-4">
                        {/* Save Changes Button */}
                        <Button 
                            onPress={handleUpdate} 
                            isDisabled={updating}
                            className="bg-blue-600 rounded-xl shadow-md active:bg-blue-800 mb-2 "
                        >
                            <HStack className="items-center space-x-2">
                                {updating ? (
                                    <Ionicons name="sync" size={20} color="white" />
                                ) : (
                                    <Ionicons name="checkmark-circle" size={20} color="white" />
                                )}
                                <ButtonText className="text-white font-semibold text-lg mr-2">
                                    {updating ? "Updating..." : "Save Changes"}
                                </ButtonText>
                            </HStack>
                        </Button>

                        <Box className="relative">
                            <Button 
                                onPress={() => navigation.navigate("Link")}
                                variant="outline"
                                className="border-2 border-purple-600 rounded-xl  bg-purple-600 active:bg-purple-800"
                            >
                                <HStack className="items-center space-x-2">
                                    <Ionicons name="link" size={20} color="#f0f0f0" />
                                    <ButtonText className="text-white font-semibold text-lg ml-2">
                                        {authData.role === "caregiver" ? "Link Elderly" : "Link Caregiver"}
                                    </ButtonText>
                                </HStack>
                            </Button>

                            {/* Notification Badge */}
                            {pendingInvites > 0 && (
                                <Box className="absolute -top-2 -right-2 bg-red-500 rounded-full min-w-6 h-6 items-center justify-center  shadow-md">
                                    <Text className="text-white text-xs font-bold">
                                        {pendingInvites > 99 ? '99+' : pendingInvites}
                                    </Text>
                                </Box>
                            )}
                        </Box>

                        {/* Logout Button */}
                        <Button 
                            onPress={handleLogout}
                            variant="outline"
                            className="border-2 border-red-600 rounded-xl bg-red-600 active:bg-red-800 mt-2"
                        >
                            <HStack className="items-center space-x-2">
                                <Ionicons name="log-out" size={20} color="#f0f0f0" />
                                <ButtonText className="text-white font-semibold text-lg ml-2">
                                    Logout
                                </ButtonText>
                            </HStack>
                        </Button>
                    </VStack>
                </Card>

                {/* App Info Card */}
                <Card className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 mt-4 border-0">
                    <HStack className="items-center justify-center">
                        <Ionicons name="heart" size={20} color="#8B5CF6" />
                        <Text className="text-gray-600 ml-2">Elder Monitoring System v1.0 • Made with care</Text>
                    </HStack>
                </Card>
            </ScrollView>
        </Box>
    );
}