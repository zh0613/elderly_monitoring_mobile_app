
import ElderlyTabs from './ElderlyTabs';
import CaregiverTabs from './CaregiverTabs';
import Login from '../scenes/Common/Login';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Register from '../scenes/Common/Register';
import { RootStackParamList } from '../model/Root';
import { useAuth } from './AuthContext';
import Record from '../scenes/elderly/recordScreen';
import CategoryScreen from '../scenes/elderly/showFullRecordScreen';


const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
    const { authData } = useAuth();
    console.log("Auth Data:", authData);

    if (!authData) {
        return (
        <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Register" component={Register} />
        </Stack.Navigator>
        );
    }

    if (authData.role === "elderly") {
        return <ElderlyTabs />;
    }

    if (authData.role === "caregiver") {
        return <CaregiverTabs />;
    }

    return null; 
}


