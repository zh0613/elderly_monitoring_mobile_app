import { useEffect, useState } from "react";
import { Button,ButtonText } from "@/components/ui/button";
import { Box } from "@/components/ui/box";
import { Input , InputField, InputIcon, InputSlot} from "@/components/ui/input";
import { VStack } from "@/components/ui/vstack";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { fetchUserFromToken, loginUser } from "@/src/services/api";
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from "@/components/ui/checkbox";
import { HStack } from "@/components/ui/hstack";
import { CheckIcon } from "@/components/ui/icon";
import { ImageBackground, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Image } from "@/components/ui/image";
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/src/model/Root";
import { useAuth } from "@/src/navigations/AuthContext";
import { Pressable } from "react-native";
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from "@react-native-async-storage/async-storage";

type LoginScreenNavProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export default function Login() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const navigation = useNavigation<LoginScreenNavProp>();
    const { login } = useAuth();

    useEffect(() => {
        const checkAutoLogin = async () => {
            try {
                const token = await AsyncStorage.getItem("authToken");
                const savedEmail = await AsyncStorage.getItem("rememberedEmail");
                console.log("token",token)
                console.log("savedEmail",savedEmail)
                if (savedEmail) setEmail(savedEmail);

                if (token) {
                    const res = await fetchUserFromToken(token); 
                    console.log("Auto-login user data:", res);
                    if (res.user) {
                        login(res.user);
                        
                    } else {
                        await AsyncStorage.removeItem("authToken");
                    }
                }
            } catch (err) {
                console.log("Auto-login failed:", err);
            }
        };
        checkAutoLogin();
    }, []);
    
    const handleLogin = async () => {
        try {
        const res = await loginUser(email, password);
        const { user, token, message } = res.data;
        console.log("Login API response:", res.data);

        if (user && user._id) {
            await AsyncStorage.setItem("userId", user._id);
            console.log("Stored token:");
            if (rememberMe && token) {
                await AsyncStorage.setItem("authToken", token);
                await AsyncStorage.setItem("rememberedEmail", email);
                const storedToken = await AsyncStorage.getItem("authToken");
        console.log("Stored token:", storedToken);
            } else {
                await AsyncStorage.removeItem("authToken");
                await AsyncStorage.removeItem("rememberedEmail");
            }

            login(user);
            alert(message);
        }
        } catch (err: any) {
        alert(err.response?.data?.error || "Something went wrong");
        }
    };
    return (
        
        <ImageBackground
            source={require('../../assets/bg-login.jpg')} 
            style={{ flex: 1, marginTop: -80}}
            resizeMode="cover"
        >
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
        >
        <ScrollView contentContainerStyle={{
            flexGrow: 1,       
            justifyContent: "center", 
            alignItems: "center",
            padding: 20,
            }}>

        <Box className="flex-1 justify-center items-center">
            <Box className="items-center mt-20">
                <Image
                    size="2xl"
                    source={require('../../assets/logo_2.png')}
                    alt="image"
                />
            </Box>

            <VStack className="w-80 space-y-5 items-center">
                
                <Heading className="text-center text-4xl font-bold mb-10 mt-8">Welcome Back</Heading>

                <Input className="w-full h-14 mb-4 border-gray-400">
                    <InputField
                        placeholder="Email"
                        value={email}
                        onChangeText={setEmail}
                        className="h-12 placeholder:text-gray-400"
                    />
                </Input>

                <Input className="w-full h-14 mb-4 border-gray-400">
                    <InputField
                        placeholder="Password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChangeText={setPassword}
                        className="h-12 placeholder:text-gray-400"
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
                <Text className="text-xs text-gray-400 mb-4">
                Password must contain uppercase, lowercase, number, and special character.
                </Text>

                <HStack className="w-full justify-between mb-4">
                    <Checkbox
                    isChecked={rememberMe}
                    onChange={setRememberMe}
                    value="remember"
                    >
                        <CheckboxIndicator className="mr-2 bg-transparent">
                            <CheckboxIcon as={CheckIcon} className=""/>
                        </CheckboxIndicator>
                        <CheckboxLabel>Remember Me</CheckboxLabel>
                    </Checkbox>
                   
                </HStack>

                <Button className="w-full h-14 bg-blue-500 mb-4"onPress={async () => {
                    await handleLogin(); 
                    
                }}>
                    <ButtonText className="text-lg text-white font-semibold">
                        Login
                    </ButtonText>
                </Button>

                <HStack space="xs" className="items-center mb-20">
                    <Text className="text-textPrimary ">Don't have an account?</Text>
                    <Button variant="link" onPress={() => navigation.navigate('Register')}>
                        <ButtonText className="text-main underline" >
                            Register
                        </ButtonText>
                    </Button> 
                </HStack>


                
            </VStack>
        </Box>
    </ScrollView>
    </KeyboardAvoidingView>
    </ImageBackground>

    );
}


