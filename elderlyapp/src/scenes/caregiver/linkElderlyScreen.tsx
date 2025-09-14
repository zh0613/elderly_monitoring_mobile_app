import { Box } from "@/components/ui/box";
import { Toast, ToastDescription, ToastTitle, useToast } from "@/components/ui/toast";
import { acceptInvitation, fetchUserProfile, getPendingInvites, searchElderly, sendInvitation } from "@/src/services/api";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { Input, InputField } from "@/components/ui/input";
import { Button, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { RouteProp } from "@react-navigation/native";
import { LinkStackParamList } from "@/src/navigations/CaregiverTabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/src/model/Root";
import { useAuth } from "@/src/navigations/AuthContext";
import * as Clipboard from "expo-clipboard";
import { BaseUser } from "@/src/model/Caregiver";


type LinkPageRouteProp = RouteProp<LinkStackParamList, "Link">;
type LinkScreenNavProp  = NativeStackNavigationProp<
    LinkStackParamList,
    "Link"
    >;


export default function LinkElderlyScreen({ route, navigation }:{
    route: LinkPageRouteProp;
    navigation: LinkScreenNavProp ;
}) {
    const [searchEmail, setSearchEmail] = useState("");
    const [searchCode, setSearchCode] = useState("");
    const [foundElderly, setFoundElderly] = useState(null);
    const [pendingInvites, setPendingInvites] = useState([]);
    const [loading, setLoading] = useState(false);
    const toast = useToast();
    const { authData } = useAuth(); 
    const [userData,setUserData] = useState<BaseUser | null>(null);

    useEffect(() => {
        loadPendingInvites();
        
    }, []);

     useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetchUserProfile(authData._id);
    
                setUserData(res); 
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

    const loadPendingInvites = async () => {
        try {
        const res = await getPendingInvites(authData._id);
        setPendingInvites(res);
        } catch (err) {
        console.error("Failed to load pending invites:", err);
        }
    };

    const handleSearch = async () => {
        setLoading(true);
        try {
        const res = await searchElderly(searchEmail, searchCode);
        setFoundElderly(res);
        } catch (err) {
        console.error("Elderly not found", err);
        setFoundElderly(null);
        showToast("Elderly not found", "error");
        } finally {
        setLoading(false);
        }
    };

    const handleSendInvite = async () => {
        if (!foundElderly) return;

            const data = await sendInvitation(authData._id, foundElderly.id);

            if (data.error) {
                console.log("This is the error message:", data.error);
                showToast( data.error );
                return null;
            }

            showToast("Invitation sent!", "success");
            loadPendingInvites();
    };
    
    const handleCopyInviteCode = async () => {
            if (!userData?.inviteCode) return;
            await Clipboard.setStringAsync(userData?.inviteCode);
    
            toast.show({
                placement: "top",
                duration: 2000,
                render: () => (
                    <Toast action="success" variant="solid">
                        <ToastTitle>Copied!</ToastTitle>
                        <ToastDescription>
                            Invite code copied to clipboard
                        </ToastDescription>
                    </Toast>
                ),
            });
        };
        

    const showToast = (message, type = "info") => {
        const id = Math.random().toString();
        toast.show({
        id,
        placement: "top",
        duration: 3000,
        render: () => (
            <Toast variant={type === "success" ? "solid" : "outline"}>
                <ToastTitle>{type === "success" ? "Success" : "Info"}</ToastTitle>
                <ToastDescription>{message}</ToastDescription>
            </Toast>
        ),
        });
    };
    return(
            <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
            >
            <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20 }}>
                {authData?.role === "caregiver" && (
                    <Box >
                        <Text bold size="xl" className="mb-4">Connect with Elderly</Text>


                    <VStack space="sm" className="mb-6">
                        <Input>
                            <InputField
                                placeholder="Search by Email"
                                value={searchEmail}
                                onChangeText={setSearchEmail}
                            />
                        </Input>
                        <Input>
                            <InputField
                                placeholder="Search by Invite Code"
                                value={searchCode}
                                onChangeText={setSearchCode}
                            />
                        </Input>
                        <Button onPress={handleSearch} className="mt-2">
                            <ButtonText>Search</ButtonText>
                        </Button>
                    </VStack>
                    

                    {foundElderly && (
                        <Box className="p-4 mb-6 bg-white rounded-lg shadow-md border border-gray-200">

                        <Text>{foundElderly.email}</Text>
                        <HStack space="sm" className="mt-2">
                            {/* <Button onPress={() => handleCopyInvite(foundElderly.inviteCode)} className="flex-1">
                            <ButtonText>Copy Invite Code</ButtonText>
                            </Button> */}
                            <Button onPress={handleSendInvite} className="flex-1">
                            <ButtonText>Send Invitation</ButtonText>
                            </Button>
                        </HStack>
                        </Box>
                    )}
                    </Box>
                )}

                {authData?.role === "elderly" && (
                <Box>
                    <Box className="bg-white rounded-2xl shadow-md p-4 mx-4 mt-6 border-1 border-gray-200">
                    <VStack space="md">
                        <Text className="text-xl font-semibold text-gray-800">
                            Your Invite Code
                        </Text>

                        <HStack space="sm" className="align-items-center">
                            <Input isReadOnly className="flex-1 rounded-lg">
                                <InputField value={userData?.inviteCode} readOnly />
                            </Input>

                            <Button
                                action="primary"
                                variant="solid"
                                size="sm"
                                className="border-2"
                                onPress={handleCopyInviteCode}  
                            >
                                <Text className="text-white">Copy</Text>
                            </Button>
                        </HStack>

                        <Text className="text-sm text-gray-500">
                            Share this code with your caregiver/elderly to connect.
                        </Text>
                    </VStack>
                
                    <Box>
                        <Text bold className="mb-2 mt-2">Pending Invitations</Text>
                        <VStack space="sm">
                        {pendingInvites.length === 0 && <Text>No pending invitations.</Text>}
                        {pendingInvites.map((invite) => (
                            <Box
                        key={invite._id}
                        className="p-4 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col gap-3"
                        >
                        {/* Top: Invite Info */}
                        <Box className="flex flex-col">
                            <Text className="font-medium text-gray-800">{invite.from.email}</Text>
                            <Text className="text-sm text-gray-500">Status: {invite.status}</Text>
                        </Box>

                        {/* Action Buttons */}
                        <HStack space="md" className="justify-end">
                            <Button
                            onPress={async () => {
                                try {
                                await acceptInvitation(invite._id, "accept");
                                loadPendingInvites();
                                } catch (err) {
                                console.error(err);
                                }
                            }}
                            className="bg-blue-500 rounded-full px-4 py-2 shadow-sm active:scale-95 transition-transform"
                            >
                            <ButtonText className="text-white font-medium">Accept</ButtonText>
                            </Button>

                            <Button
                            onPress={async () => {
                                try {
                                await acceptInvitation(invite._id, "reject");
                                loadPendingInvites();
                                } catch (err) {
                                console.error(err);
                                }
                            }}
                            className="bg-red-500 rounded-full px-4 py-2 shadow-sm active:scale-95 transition-transform"
                            >
                            <ButtonText className="text-white font-medium">Decline</ButtonText>
                            </Button>
                        </HStack>
                        </Box>
                        ))}
                        </VStack>
                    </Box> 
                    </Box>
                </Box>
                    
                )}
                

            </ScrollView>
            </KeyboardAvoidingView>

    )


}




           
 