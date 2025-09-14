import { View } from "react-native";
import { Text } from '@/components/ui/text';
import { VStack } from "@/components/ui/vstack";
import { Heading } from "@/components/ui/heading";
import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { RootStackParamList } from "@/src/model/Root";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { useEffect } from "react";
import { useAuth } from "@/src/navigations/AuthContext";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Image } from "react-native";
import { HStack } from "@/components/ui/hstack";


const categories = [
    { key: "prescriptions", label: "Treatments", img: require("../../assets/treatments.png") ,color:"bg-purple-300"},
    { key: "doctorsNotes", label: "Doctor’s Notes", img: require("../../assets/doctor.png") ,color:"bg-blue-300"},
    { key: "personalDetails", label: "Personal Details", img: require("../../assets/vital.png"),color:"bg-red-300" },
];

type RecordScreenNavProp = NativeStackNavigationProp<RootStackParamList, 'Record'>;

export default function Record() {
    const navigation = useNavigation<RecordScreenNavProp>();

    return (
            <VStack className="flex-1 p-4">
            <Heading size="xl" className="text-center mb-6">
                Elderly Records
            </Heading>

            {/* Fill rest of screen equally */}
            <VStack className="flex-1">
                {categories.map((cat) => (
                <VStack key={cat.key} className="flex-1 m-2">
                    <Button className={`flex-1 w-full rounded-2xl ${cat.color}`}
                    onPress={() => {
                        console.log("type",cat.key)
                        navigation.navigate("Category", { type: cat.key, label: cat.label });
                        console.log(`Navigating to Category: ${cat.label}`);
                    }}>
                    <HStack className="flex-1 items-center justify-center space-x-3">
                        <Image
                        source={cat.img}
                        style={{ width: 80, height: 80 }}
                        resizeMode="contain"
                        />
                        <ButtonText className="text-2xl font-bold text-white">
                        {cat.label}
                        </ButtonText>
                    </HStack>
                    </Button>
                </VStack>
                ))}
            </VStack>
            </VStack>
    );
}