
import React from 'react';
import { VStack } from '@/components/ui/vstack';
import { Box } from '@/components/ui/box';
import {Center} from '@/components/ui/center';
import { Text } from '@/components/ui/text';
import { Button, ButtonText } from '@/components/ui/button';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { updateUserLocation } from '@/src/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from "expo-location";



export default function HomeScreen() {

  return (
    <Box className='flex-1 bg-white p-4' >
      <Center className='flex-1'>
        <VStack className='items-center space-y-4'>
          <Text className='text-3xl text-primary' bold>
            Welcome Back!
          </Text>

          <Button
          size='lg'
            className='w-full bg-primary main'
            onPress={() => {
              
            }}
          >
            <Text className='text-main'>SOS</Text>
          </Button>

          <Button
          onPress={async () => {
    try {
      let { coords } = await Location.getCurrentPositionAsync({});
      const elderlyId = await AsyncStorage.getItem("userId");
      console.log(elderlyId)
      if (elderlyId) {
        await updateUserLocation(elderlyId, coords.latitude, coords.longitude);
        
      } else {
        console.warn("⚠️ No userId found in storage");
      }
    } catch (err) {
      console.error("❌ Failed to get location:", err);
    }
  }}
        >
          <ButtonText>Update Location</ButtonText>
          </Button>
      
        </VStack>
      </Center>
    </Box>
  );
}