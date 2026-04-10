import { useState, useEffect } from 'react';
import * as Location from 'expo-location';

interface LocationState {
  location: Location.LocationObject | null;
  address: string | null;
  error: string | null;
  loading: boolean;
  permissionStatus: Location.PermissionStatus | null;
}

interface UseLocationOptions {
  enableHighAccuracy?: boolean;
  timeInterval?: number;
  distanceInterval?: number;
  watchPosition?: boolean;
}

export function useLocation(options: UseLocationOptions = {}) {
  const [state, setState] = useState<LocationState>({
    location: null,
    address: null,
    error: null,
    loading: true,
    permissionStatus: null,
  });

  const {
    enableHighAccuracy = true,
    timeInterval = 5000,
    distanceInterval = 10,
    watchPosition = false,
  } = options;

  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;

    const initializeLocation = async () => {
      try {
        setState(prev => ({ ...prev, loading: true }));

        // Request permissions
        const { status } = await Location.requestForegroundPermissionsAsync();
        setState(prev => ({ ...prev, permissionStatus: status }));

        if (status !== 'granted') {
          setState(prev => ({
            ...prev,
            error: 'Permission to access location was denied',
            loading: false,
          }));
          return;
        }

        if (watchPosition) {
          // Watch position
          subscription = await Location.watchPositionAsync(
            {
              accuracy: enableHighAccuracy
                ? Location.Accuracy.High
                : Location.Accuracy.Balanced,
              timeInterval,
              distanceInterval,
            },
            (location) => {
              setState(prev => ({ ...prev, location }));
              updateAddress(location.coords.latitude, location.coords.longitude);
            }
          );
        } else {
          // Get current position once
          const location = await Location.getCurrentPositionAsync({
            accuracy: enableHighAccuracy
              ? Location.Accuracy.High
              : Location.Accuracy.Balanced,
          });
          
          setState(prev => ({ ...prev, location }));
          await updateAddress(location.coords.latitude, location.coords.longitude);
        }
      } catch (error) {
        setState(prev => ({
          ...prev,
          error: (error as Error).message,
        }));
      } finally {
        setState(prev => ({ ...prev, loading: false }));
      }
    };

    const updateAddress = async (latitude: number, longitude: number) => {
      try {
        const [address] = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        if (address) {
          const formattedAddress = [
            address.street,
            address.city,
            address.region,
            address.country,
            address.postalCode,
          ]
            .filter(Boolean)
            .join(', ');
          
          setState(prev => ({ ...prev, address: formattedAddress }));
        }
      } catch (error) {
        console.error('Error getting address:', error);
      }
    };

    initializeLocation();

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [enableHighAccuracy, timeInterval, distanceInterval, watchPosition]);

  const refreshLocation = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      
      const location = await Location.getCurrentPositionAsync({
        accuracy: enableHighAccuracy
          ? Location.Accuracy.High
          : Location.Accuracy.Balanced,
      });
      
      setState(prev => ({ ...prev, location }));
      
      const [address] = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (address) {
        const formattedAddress = [
          address.street,
          address.city,
          address.region,
          address.country,
          address.postalCode,
        ]
          .filter(Boolean)
          .join(', ');
        
        setState(prev => ({ ...prev, address: formattedAddress }));
      }
      
      setState(prev => ({ ...prev, loading: false }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: (error as Error).message,
        loading: false,
      }));
    }
  };

  const getLocation = async (): Promise<Location.LocationObject> => {
    return await Location.getCurrentPositionAsync({
      accuracy: enableHighAccuracy
        ? Location.Accuracy.High
        : Location.Accuracy.Balanced,
    });
  };

  const getAddress = async (latitude: number, longitude: number): Promise<string> => {
    const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
    
    if (address) {
      return [
        address.street,
        address.city,
        address.region,
        address.country,
        address.postalCode,
      ]
        .filter(Boolean)
        .join(', ');
    }
    
    return `${latitude}, ${longitude}`;
  };

  return {
    ...state,
    refreshLocation,
    getLocation,
    getAddress,
  };
}