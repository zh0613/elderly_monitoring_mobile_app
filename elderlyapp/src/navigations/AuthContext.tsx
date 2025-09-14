import { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { fetchUserProfile, updateUserLocation } from "../services/api";

const AuthContext = createContext<any>(null);

export const AuthProvider = ({ children }) => {

    const [authData, setAuthData] = useState(null); 
        useEffect(() => {
        if (!authData || authData.role !== "elderly") return; 

        let locationSub: Location.LocationSubscription | null = null;

        const initTracking = async () => {
            
            const fullProfile = await fetchUserProfile(authData._id);

            if (!fullProfile.extraData?.locationFunction) return;

            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") return;

            locationSub = await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.Balanced, timeInterval: 30000 },
            async (loc) => {
                const { latitude, longitude } = loc.coords;
                await updateUserLocation(authData._id, latitude, longitude);
            }
            );
        };

        initTracking();

        return () => {
            if (locationSub) {
            locationSub.remove();
            locationSub = null;
            }
        };
    }, [authData]);

    const login = (data: any) => {
    setAuthData(data);
        AsyncStorage.setItem("authData", JSON.stringify(data));
    };

    const logout = async () => {
        setAuthData(null);
        await AsyncStorage.removeItem("authData");
        await AsyncStorage.removeItem("userId");
        await AsyncStorage.removeItem("authToken");
        await AsyncStorage.removeItem("rememberedEmail");
    };
    return (
        <AuthContext.Provider value={{ authData, login,logout }}>
        {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
