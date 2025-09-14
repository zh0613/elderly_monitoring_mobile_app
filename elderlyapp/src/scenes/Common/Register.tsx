import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from "@/components/ui/checkbox";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { ChevronDownIcon } from "@/components/ui/icon";
import { Input, InputField, InputSlot } from "@/components/ui/input";
import { Select, SelectBackdrop, SelectContent, SelectDragIndicator, SelectDragIndicatorWrapper, SelectIcon, SelectInput, SelectItem, SelectPortal, SelectTrigger } from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { RootStackParamList } from "@/src/model/Root";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import {  registerUser } from "@/src/services/api";
import Ionicons from 'react-native-vector-icons/Ionicons';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

WebBrowser.maybeCompleteAuthSession();


type ReactScreenNavProp = NativeStackNavigationProp<RootStackParamList, 'Register'>;

export default function Register() {
    const navigation = useNavigation<ReactScreenNavProp>();
    const [role, setRole] = useState<'caregiver' | 'elderly'>('caregiver');
    const [formData, setFormData] = useState<any>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showPassword, setShowPassword] = useState(false);
    const [gender, setGender] = useState<'male' | 'female'>('male');
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [date, setDate] = useState<Date>(new Date());
    const [showDate, setShowDate] = useState(false);

    const [ready, setReady] = useState(false);

    useEffect(() => {
    setReady(true);
    }, []);

    
  

    
    const caregiverFields = [
        'fullname',
        'dateOfBirth',
        'gender',
        'email',
        'phone',
        'password',
    ];


    const elderlyFields = [
        'fullname',
        'dateOfBirth',
        'gender',
        'email',
        'phone',
        'password',
    ];


    const handleInputChange = (field: string, value: string) => {
        setFormData((prev: any) => ({ ...prev, [field]: value }));
    };
    const handleGenderChange = (value: 'male' | 'female') => {
        setGender(value);
        setFormData((prev: any) => ({ ...prev, gender: value }));
    };


    const handleRegister = async () => {
        if (validateForm()) {
            console.log("Registering:", role, formData);

            const payload: any = {
            ...formData, 
                role,
                gender,
                };

                if (role === "caregiver") {
                payload.assignedElderly = formData.assignedElderly ? [formData.assignedElderly] : [];
                } else if (role === "elderly") {
                payload.caregiverId = null;
                payload.medicalConditions = formData.medicalConditions?.split(",") || [];
                payload.emergencyContact = formData.emergencyContact || "";
                }

            try {
                const res = await registerUser(payload);
                navigation.navigate("Login");
            } catch (err) {
                console.error("Register failed", err);
                }
        }
    };


    const validateForm = () => {
        const requiredFields = role === 'caregiver' ? caregiverFields : elderlyFields;
        let newErrors: Record<string, string> = {};

        requiredFields.forEach((field) => {
            if (!formData[field] || String(formData[field]).trim() === '') {
            newErrors[field] = 'This field is required';
            }
        });

        if (formData.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
            newErrors.email = 'Please enter a valid email address';
            }
        }

        if (formData.phone) {
            const phoneRegex = /^[0-9]{10,11}$/;
            if (!phoneRegex.test(formData.phone)) {
            newErrors.phone = 'Please enter a valid phone number (10–11 digits)';
            }
        }

        if (formData.password) {
            const password = formData.password;
            const passwordErrors: string[] = [];

            if (password.length < 8) {
                passwordErrors.push('At least 8 characters');
            }
            if (!/[A-Z]/.test(password)) {
                passwordErrors.push('At least one uppercase letter');
            }
            if (!/[a-z]/.test(password)) {
                passwordErrors.push('At least one lowercase letter');
            }
            if (!/[0-9]/.test(password)) {
                passwordErrors.push('At least one number');
            }
            if (!/[@$!%*?&]/.test(password)) {
                passwordErrors.push('At least one special character (@$!%*?&)');
            }

            if (passwordErrors.length > 0) {
                newErrors.password = passwordErrors.join(', ');
            }
        }
        if (!gender) {
            newErrors["gender"] = "This field is required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const renderInput = (field: string, label: string, placeholder: string) => (
        <VStack space="xs" key={field} className="m-2">
            <Text>{label}</Text>
                <Input variant="outline" className={` rounded-lg ${errors[field] ? 'red' : 'gray-400'} border-gray-300`}>
                    <InputField
                    placeholder={placeholder}
                    value={formData[field] || ''}
                    onChangeText={(text) => handleInputChange(field, text)}
                    />
                </Input>
                {errors[field] && <Text className="text-red-500 text-sm">{errors[field]}</Text>}
        </VStack>
    );
    if (!ready) return null;
    return (
        
            <LinearGradient
            colors={['#E0F2FE', '#BFDBFE']} 
            style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 16 }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                >
                <KeyboardAwareScrollView
                    contentContainerStyle={{ padding: 20 }}
                    keyboardShouldPersistTaps="handled"
                >
                <Box className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6 mx-auto">
                <Heading size="xl" className="text-center font-bold text-gray-800 mb-1">Register</Heading>
                <Text className="text-center text-gray-500 mb-6">Create your account to get started</Text>
                    <VStack className="space-y-4">
                        <Box className="m-2">
                            <Text className="mb-1  font-medium">Role</Text>
                            
                            <Select onValueChange={(value: 'caregiver' | 'elderly') => setRole(value)}>
                                <SelectTrigger variant="outline" size="md" className="w-full border border-gray-300 rounded-lg">
                                
                                <SelectInput placeholder="Select role" className="flex-1" />
                                <SelectIcon className="mr-2" as={ChevronDownIcon} />
                                </SelectTrigger>
                                <SelectPortal>
                                <SelectBackdrop />
                                <SelectContent className="bg-white">
                                    <SelectDragIndicatorWrapper>
                                    <SelectDragIndicator />
                                    </SelectDragIndicatorWrapper>
                                    <SelectItem label="Caregiver" value="caregiver" />
                                    <SelectItem label="Elderly" value="elderly" />
                                </SelectContent>
                                </SelectPortal>
                            </Select>
                        </Box>
                    

                        {renderInput("fullname", "Full Name", "Enter your full name")}
                        <Text>Date of Birth</Text>
                        <Input className={`rounded-lg ${errors["dateOfBirth"] ? 'red' : 'border-gray-300'} m-2`}>
                            <InputField
                            placeholder="Select Date of Birth"
                            value={formData.dateOfBirth || ""}
                            editable={false}
                            onPressIn={() => setShowDate(true)}
                            />
                        </Input>
                        {errors["dateOfBirth"] && <Text className="text-red-500 text-sm">{errors["dateOfBirth"]}</Text>}
                            {showDate && (
                            <DateTimePickerModal
                                isVisible={showDate}
                                mode="date"
                                date={date}
                                display={Platform.OS === "ios" ? "inline" : "spinner"}
                                onConfirm={(selectedDate) => {
                                setShowDate(false);
                                setDate(selectedDate);
                                setFormData(prev => ({
                                    ...prev,
                                    dateOfBirth: selectedDate.toISOString().split("T")[0],
                                }));
                                }}
                                onCancel={() => setShowDate(false)}
                                pickerContainerStyleIOS={{
                                    alignItems: "center", 
                                }}
                            />
                            )}
                        <Box className="m-2">
                            <Text className="mb-1font-medium">Gender</Text>
                            
                            <Select
                                onValueChange={(value: 'male' | 'female') => handleInputChange("gender", value)}
                            >
                                <SelectTrigger variant="outline" size="md" className="w-full border border-gray-300 rounded-lg">
                                <SelectInput placeholder="Select Gender" className="flex-1" />

                                <SelectIcon as={ChevronDownIcon} className="mr-2" />
                                </SelectTrigger>

                                <SelectPortal>
                                <SelectBackdrop />
                                <SelectContent className="bg-white">
                                    <SelectDragIndicatorWrapper>
                                    <SelectDragIndicator />
                                    </SelectDragIndicatorWrapper>
                                    <SelectItem label="Male" value="male" />
                                    <SelectItem label="Female" value="female" />
                                </SelectContent>
                                </SelectPortal>
                            </Select>
                        </Box>
                        {renderInput("email", "Email", "Enter your email")}
                        {renderInput("phone", "Phone", "Enter your phone number")}

                        <VStack space="xs" key={"password"} className="m-2">
                            <Text>Password</Text>
                            <Input variant="outline" className={` rounded-lg ${errors["password"] ? 'red' : 'border-gray-300'}`}>
                                <InputField
                                placeholder={"Enter your password"}
                                secureTextEntry
                                value={formData["password"] || ''}
                                onChangeText={(text) => handleInputChange("password", text)}
                                />
                                <InputSlot>
                                    <Pressable onPress={() => setShowPassword(!showPassword)} style={{ paddingHorizontal: 8 }}>
                                    <Ionicons
                                        name={showPassword ? "eye-off" : "eye"}
                                        size={20}
                                        color="gray"
                                    />
                                    </Pressable>
                                </InputSlot>
                            </Input>

                                {errors["password"] && <Text className="text-red-500 text-sm">{errors["password"]}</Text>}
                        </VStack>

                        <Button className="mt-4 m-2 bg-blue-500 rounded-xl shadow-md" onPress={handleRegister}>
                            <ButtonText className="text-white font-semibold">Register</ButtonText>
                        </Button>
                        

                        <HStack space="xs" className="items-center justify-center mt-1">
                                <Text className="text-textPrimary ">Already have an account?</Text>
                                <Button variant="link" onPress={() => navigation.navigate('Login')}>
                                    <ButtonText className="text-main underline" >
                                        Login
                                    </ButtonText>
                                </Button>
                        </HStack>

                        
                    </VStack>
                </Box>
                </KeyboardAwareScrollView>
                </KeyboardAvoidingView>
    
            </LinearGradient>

    );
}

