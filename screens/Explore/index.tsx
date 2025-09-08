import { DirectionPolyline, WalkingRoutePolyline } from '@/components/DirectionRoute';
import FloatingChatButton from '@/components/FloatingChatButton/FloatingChatButton';
import { LocationPermissionPrompt } from '@/components/LocationPermissionPrompt';
import { MechanicList } from '@/components/MechanicList';
import { MechanicMarker } from '@/components/MechanicMarker';
import { StaticUserLocationMarker } from '@/components/StaticUserLocationMarker';
import { WalkingNavigationButton } from '@/components/WalkingNavigationButton';
import { WalkingNavigationOverlay } from '@/components/WalkingNavigationOverlay';
import { Colors } from '@/constants/Colors';
import { useDirection } from '@/hooks/useDirection';
import { useLocation } from '@/hooks/useLocation';
import { useMechanics } from '@/hooks/useMechanics';
import { useWalkingNavigation } from '@/hooks/useWalkingNavigation';
import { Location } from '@/types/location';
import {
    BORDER_RADIUS,
    FONT_SIZES,
    PADDING,
    SPACING,
    getSafeAreaInsets,
    isSmallScreen
} from '@/utils/responsive';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    Linking,
    Modal,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import AppBar from '../../components/AppBar/AppBar';

const ExploreScreen = () => {
    const router = useRouter();
    const mapRef = useRef<MapView>(null);

    const {
        location,
        loading: locationLoading,
        error: locationError,
        permissionStatus,
        showPermissionPrompt,
        getCurrentLocation,
        useDefaultLocation,
        requestLocationPermission,
        setShowPermissionPrompt
    } = useLocation();
    const {
        mechanics,
        loading: mechanicsLoading,
        error: mechanicsError,
        hasMorePages,
        fetchMechanics,
        loadMoreMechanics,
        refreshMechanics
    } = useMechanics();

    const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
    const [showRouteModal, setShowRouteModal] = useState(false);
    const [showDestinationPicker, setShowDestinationPicker] = useState(false);
    const [showNavigationGuide, setShowNavigationGuide] = useState(false);
    const [showWalkingNavigation, setShowWalkingNavigation] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [userProgress, setUserProgress] = useState(0); // 0-100 percentage
    const lastFetchedLocation = useRef<string | null>(null);
    const slideAnim = useRef(new Animated.Value(0)).current;

    const {
        currentRoute,
        selectedMechanic,
        availableDirections,
        loading: directionsLoading,
        error: directionsError,
        getDirectionsToMechanic,
        getDirectionsToMechanics,
        selectMechanic,
        clearDirections,
        updatePreferences,
        getPreferences,
        decodePolyline,
        getRouteInfo,
        hasDirectionsForMechanic,
        getDirectionsForMechanic,
        setCurrentRoute,
        setSelectedMechanic
    } = useDirection();

    const {
        navigationState: walkingNavState,
        walkingSteps,
        startNavigation: startWalkingNavigation,
        stopNavigation: stopWalkingNavigation,
        updateUserLocation: updateWalkingLocation,
        skipToNextStep: skipWalkingStep,
        goToPreviousStep: goToPreviousWalkingStep,
    } = useWalkingNavigation();


    // Get user location on mount
    useEffect(() => {
        const initializeLocation = async () => {
            try {
                console.log('ExploreScreen - Initializing location...');
                await getCurrentLocation();
            } catch (error) {
                console.error('ExploreScreen - Failed to get location on mount:', error);
                // Use default location as fallback
                console.log('ExploreScreen - Falling back to default location');
                useDefaultLocation();
            }
        };

        // Only initialize if we don't have location and aren't currently loading
        if (!location && !locationLoading) {
            console.log('ExploreScreen - No location available, initializing...');
            initializeLocation();
        } else if (location) {
            console.log('ExploreScreen - Location already available:', location);
        }
    }, [location, locationLoading, getCurrentLocation, useDefaultLocation]);

    // Fetch mechanics when location is available
    useEffect(() => {
        if (location && !mechanicsLoading) {
            const locationKey = `${location.latitude.toFixed(6)},${location.longitude.toFixed(6)}`;

            // Only fetch if we haven't already fetched for this exact location
            if (lastFetchedLocation.current !== locationKey) {
                console.log('ExploreScreen - Location available, fetching mechanics:', location);
                lastFetchedLocation.current = locationKey;
                fetchMechanics(location);
            } else {
                console.log('ExploreScreen - Already fetched mechanics for this location, skipping');
            }
        }
    }, [location, mechanicsLoading]);

    // Remove automatic direction fetching - only get directions when mechanic is tapped

    // Handle location errors
    useEffect(() => {
        if (locationError) {
            console.warn('ExploreScreen - Location error:', locationError);
            // Auto-fallback to default location if there's a persistent error
            if (!location) {
                console.log('ExploreScreen - No location available, using default location');
                useDefaultLocation();
            }
        }
    }, [locationError, location, useDefaultLocation]);

    // Handle mechanics errors
    useEffect(() => {
        if (mechanicsError) {
            // Show a more user-friendly message for "no mechanics found"
            const isNoMechanicsError = mechanicsError.toLowerCase().includes('no mechanics') ||
                mechanicsError.toLowerCase().includes('could not be found');

            if (isNoMechanicsError) {
                Alert.alert(
                    'No Mechanics Found',
                    'We couldn\'t find any mechanics in your area at the moment. This might be because:\n\n• There are no registered mechanics nearby\n• Your location is in a remote area\n• Temporary service issues\n\nPlease try again later or consider expanding your search area.',
                    [
                        { text: 'OK', style: 'default' },
                        { text: 'Retry', onPress: () => location && fetchMechanics(location) }
                    ]
                );
            } else {
                Alert.alert('Service Error', mechanicsError);
            }
        }
    }, [mechanicsError, location, fetchMechanics]);

    const handleRetryLocation = async () => {
        try {
            await getCurrentLocation();
        } catch (error) {
            console.error('Location retry error:', error);
            // If location fails, use default location as fallback
            useDefaultLocation();
            Alert.alert(
                'Location Error',
                'Failed to get your current location. Using default location instead.',
                [
                    { text: 'OK', style: 'default' },
                    { text: 'Try Again', onPress: getCurrentLocation }
                ]
            );
        }
    };

    const handleClearDirections = () => {
        console.log('ExploreScreen - Clearing directions manually');
        clearDirections();
    };

    const handleDirectionModeChange = async (mode: 'driving' | 'walking') => {
        console.log('ExploreScreen - Changing direction mode to:', mode);
        updatePreferences({ mode });

        // If we have a selected mechanic and location, get new directions with the new mode
        if (selectedMechanic && location) {
            await getDirectionsToMechanic(location, selectedMechanic);
        }
    };

    const handleMechanicPress = async (mechanic: any) => {
        console.log('ExploreScreen - Mechanic pressed:', mechanic.shop_name);
        await handleDestinationSelect(mechanic);
    };

    const handleDestinationSelect = async (mechanic: any) => {
        console.log('ExploreScreen - Destination selected:', mechanic.shop_name);
        setShowDestinationPicker(false);

        if (!location) {
            Alert.alert('Location Required', 'Please enable location services to get directions.');
            return;
        }

        try {
            // Set the selected mechanic first
            setSelectedMechanic(mechanic);

            // Get directions to the selected mechanic
            console.log('ExploreScreen - Getting directions for:', mechanic.shop_name);
            const mechanicDirection = await getDirectionsToMechanic(location, mechanic);

            if (mechanicDirection) {
                console.log('ExploreScreen - Route found:', mechanicDirection.distanceText, mechanicDirection.durationText);
            } else {
                Alert.alert('Route Not Found', 'Sorry, we couldn\'t find a route to this mechanic. Please try again or select a different mechanic.');
            }
        } catch (error) {
            console.error('Error getting directions:', error);
            Alert.alert('Navigation Error', 'Something went wrong while finding your route. Please check your internet connection and try again.');
        }
    };

    const handleCallMechanic = async (phoneNumber: string) => {
        try {
            // Clean the phone number (remove all non-digit characters except +)
            let cleanPhoneNumber = phoneNumber.replace(/[^\d+]/g, '');

            // Create the tel: URL
            const phoneUrl = `tel:${cleanPhoneNumber}`;

            // Direct redirect to phone app without confirmation
            await Linking.openURL(phoneUrl);

        } catch (error) {
            console.error('Error making phone call:', error);
            Alert.alert(
                'Call Failed',
                'We couldn\'t open your phone app. You can call this mechanic manually.',
                [
                    { text: 'OK' },
                    {
                        text: 'Copy Number',
                        onPress: () => {
                            Alert.alert('Phone Number', `Here\'s the number: ${phoneNumber}`);
                        }
                    }
                ]
            );
        }
    };

    const handleSendSMS = async (phoneNumber: string) => {
        try {
            // Clean the phone number (remove all non-digit characters except +)
            let cleanPhoneNumber = phoneNumber.replace(/[^\d+]/g, '');

            // Create the sms: URL
            const smsUrl = `sms:${cleanPhoneNumber}`;

            // Direct redirect to SMS app without confirmation
            await Linking.openURL(smsUrl);

        } catch (error) {
            console.error('Error opening SMS app:', error);
            Alert.alert(
                'SMS Failed',
                'We couldn\'t open your messaging app. You can send a text message manually.',
                [
                    { text: 'OK' },
                    {
                        text: 'Copy Number',
                        onPress: () => {
                            Alert.alert('Phone Number', `Here\'s the number: ${phoneNumber}`);
                        }
                    }
                ]
            );
        }
    };

    // Function to fit map to show the entire route
    const fitMapToRoute = useCallback(() => {
        if (mapRef.current && currentRoute && location && selectedMechanic) {
            try {
                console.log('ExploreScreen - Attempting to fit map to route');
                console.log('ExploreScreen - Current route:', currentRoute);
                console.log('ExploreScreen - User location:', location);
                console.log('ExploreScreen - Selected mechanic:', selectedMechanic);

                // Using MapViewDirections now, so just fit to user and mechanic locations
                const coordinates = [
                    { latitude: location.latitude, longitude: location.longitude },
                    { latitude: selectedMechanic.latitude, longitude: selectedMechanic.longitude }
                ];
                console.log('ExploreScreen - Route coordinates:', coordinates);

                console.log('ExploreScreen - Fitting map to user and mechanic locations');
                console.log('ExploreScreen - User location:', coordinates[0]);
                console.log('ExploreScreen - Mechanic location:', coordinates[1]);

                mapRef.current.fitToCoordinates(coordinates, {
                    edgePadding: { top: 100, right: 50, bottom: 100, left: 50 },
                    animated: true,
                });

                console.log('ExploreScreen - Map fitting completed');
            } catch (error) {
                console.error('ExploreScreen - Error fitting map to route:', error);
                // Fallback to just user and mechanic locations
                if (mapRef.current && location && selectedMechanic) {
                    mapRef.current.fitToCoordinates([
                        { latitude: location.latitude, longitude: location.longitude },
                        { latitude: selectedMechanic.latitude, longitude: selectedMechanic.longitude }
                    ], {
                        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
                        animated: true,
                    });
                }
            }
        }
    }, [currentRoute, location, selectedMechanic]);

    // Auto-fit map to route when a route is selected
    useEffect(() => {
        if (currentRoute && selectedMechanic) {
            // Small delay to ensure the route is rendered
            const timer = setTimeout(() => {
                fitMapToRoute();
            }, 500);

            return () => clearTimeout(timer);
        }
    }, [currentRoute, selectedMechanic, fitMapToRoute]);

    // Don't automatically show route modal - let user decide when to view it

    const closeRouteModal = () => {
        Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start(() => {
            setShowRouteModal(false);
            handleClearDirections();
        });
    };

    const hideRouteModal = () => {
        Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start(() => {
            setShowRouteModal(false);
        });
    };

    const showRouteModalAgain = () => {
        if (currentRoute && selectedMechanic) {
            setShowRouteModal(true);
            Animated.timing(slideAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    };

    const startNavigation = () => {
        if (currentRoute && selectedMechanic) {
            setShowNavigationGuide(true);
            setCurrentStepIndex(0);
            setUserProgress(0);
            console.log('ExploreScreen - Starting navigation to:', selectedMechanic.shop_name);
        }
    };

    const nextStep = () => {
        if (currentRoute && currentRoute.legs[0] && currentRoute.legs[0].steps) {
            const totalSteps = currentRoute.legs[0].steps.length;
            if (currentStepIndex < totalSteps - 1) {
                setCurrentStepIndex(prev => prev + 1);
                const progress = ((currentStepIndex + 1) / totalSteps) * 100;
                setUserProgress(progress);
                console.log('ExploreScreen - Moving to step:', currentStepIndex + 1, 'of', totalSteps);
            }
        }
    };

    const previousStep = () => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
            const totalSteps = currentRoute?.legs[0]?.steps?.length || 1;
            const progress = (currentStepIndex / totalSteps) * 100;
            setUserProgress(progress);
            console.log('ExploreScreen - Moving to step:', currentStepIndex - 1, 'of', totalSteps);
        }
    };

    const updateUserProgress = (newProgress: number) => {
        setUserProgress(Math.max(0, Math.min(100, newProgress)));
    };

    // Walking Navigation Functions
    const handleStartWalkingNavigation = () => {
        if (!currentRoute || !selectedMechanic || !location) {
            Alert.alert('Navigation Error', 'Please select a destination first');
            return;
        }

        console.log('ExploreScreen - Starting walking navigation to:', selectedMechanic.shop_name);

        const destinationLocation: Location = {
            latitude: selectedMechanic.latitude,
            longitude: selectedMechanic.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01
        };

        startWalkingNavigation(
            currentRoute,
            destinationLocation,
            location,
            {
                onStepCompleted: (stepIndex: number) => {
                    console.log('ExploreScreen - Walking step completed:', stepIndex);
                },
                onRouteCompleted: () => {
                    console.log('ExploreScreen - Walking navigation completed');
                    Alert.alert('Navigation Complete', 'You have arrived at your destination!');
                    setShowWalkingNavigation(false);
                },
                onRouteDeviation: (deviationMeters: number) => {
                    console.log('ExploreScreen - Route deviation:', deviationMeters, 'meters');
                    if (deviationMeters > 100) {
                        Alert.alert('Route Deviation', 'You have deviated from the route. Please return to the suggested path.');
                    }
                },
                onLocationUpdate: (newLocation: Location) => {
                    console.log('ExploreScreen - Walking location update:', newLocation);
                }
            }
        );

        setShowWalkingNavigation(true);
    };

    const handleStopWalkingNavigation = () => {
        console.log('ExploreScreen - Stopping walking navigation');
        stopWalkingNavigation();
        setShowWalkingNavigation(false);
    };

    const handleCloseWalkingNavigation = () => {
        setShowWalkingNavigation(false);
    };

    const isLoading = locationLoading || mechanicsLoading;
    const safeAreaInsets = getSafeAreaInsets();

    return (
        <SafeAreaView style={styles.container}>
            <AppBar title="Explore" />

            {location ? (
                <>
                    {/* View Mode Toggle */}
                    <View style={styles.viewToggleContainer}>
                        <TouchableOpacity
                            style={[styles.viewToggleButton, viewMode === 'map' && styles.viewToggleActive]}
                            onPress={() => setViewMode('map')}
                        >
                            <Text style={[styles.viewToggleText, viewMode === 'map' && styles.viewToggleTextActive]}>
                                Map
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.viewToggleButton, viewMode === 'list' && styles.viewToggleActive]}
                            onPress={() => setViewMode('list')}
                        >
                            <Text style={[styles.viewToggleText, viewMode === 'list' && styles.viewToggleTextActive]}>
                                List
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {viewMode === 'map' ? (
                        <View style={styles.mapContainer}>
                            {/* Source/Destination Interface */}
                            <View style={styles.routeInputContainer}>
                                {/* Source (User Location) */}
                                <View style={styles.routeInputRow}>
                                    <View style={styles.routeInputIcon}>
                                        <Text style={styles.routeInputIconText}>📍</Text>
                                    </View>
                                    <View style={styles.routeInputContent}>
                                        <Text style={styles.routeInputLabel}>From</Text>
                                        <Text style={styles.routeInputValue}>Your Location</Text>
                                    </View>
                                </View>

                                {/* Destination Line */}
                                <View style={styles.routeInputDivider}>
                                    <View style={styles.routeInputDividerLine} />
                                </View>

                                {/* Destination (Mechanic Selection) */}
                                <TouchableOpacity
                                    style={styles.routeInputRow}
                                    onPress={() => setShowDestinationPicker(true)}
                                >
                                    <View style={styles.routeInputIcon}>
                                        <Text style={styles.routeInputIconText}>🔧</Text>
                                    </View>
                                    <View style={styles.routeInputContent}>
                                        <Text style={styles.routeInputLabel}>To</Text>
                                        <Text style={styles.routeInputValue}>
                                            {selectedMechanic ? selectedMechanic.shop_name : 'Select a mechanic'}
                                        </Text>
                                    </View>
                                    <View style={styles.routeInputArrow}>
                                        <Text style={styles.routeInputArrowText}>▼</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>

                            <MapView
                                ref={mapRef}
                                style={styles.map}
                                provider={PROVIDER_GOOGLE}
                                region={{
                                    ...location,
                                    latitudeDelta: 0.01, // Closer zoom
                                    longitudeDelta: 0.01,
                                }}
                                showsUserLocation={true}
                                showsMyLocationButton={true}
                                showsCompass={true}
                                showsScale={true}
                                loadingEnabled={true}
                                loadingIndicatorColor={Colors.light.PRIMARY}
                                loadingBackgroundColor={Colors.light.BACKGROUND}
                                mapType="standard"
                                onRegionChangeComplete={(region) => {
                                    console.log('ExploreScreen - Map region changed:', region);
                                }}
                                onMapReady={() => {
                                    console.log('ExploreScreen - Google Maps loaded');
                                }}
                            >
                                {/* User location marker with static styling */}
                                <StaticUserLocationMarker coordinate={location} />

                                {/* Mechanic markers - filter out invalid coordinates */}
                                {(() => {
                                    const validMechanics = mechanics.filter(mechanic =>
                                        mechanic &&
                                        typeof mechanic.latitude === 'number' &&
                                        typeof mechanic.longitude === 'number' &&
                                        !isNaN(mechanic.latitude) &&
                                        !isNaN(mechanic.longitude)
                                    );
                                    console.log(`ExploreScreen - Rendering ${validMechanics.length} mechanic markers on map`);

                                    return validMechanics.map((mechanic, index) => {
                                        const isClosest = index === 0; // First mechanic is closest (sorted by distance)
                                        const hasDirections = availableDirections.some(d => d.mechanic.id === mechanic.id);
                                        const isSelected = selectedMechanic?.id === mechanic.id;

                                        return (
                                            <MechanicMarker
                                                key={`mechanic-${mechanic.id || `${mechanic.latitude}-${mechanic.longitude}-${index}`}`}
                                                mechanic={mechanic}
                                                userLocation={location}
                                                onPress={handleMechanicPress}
                                                isClosest={isClosest}
                                                hasDirections={hasDirections}
                                                isSelected={isSelected}
                                            />
                                        );
                                    });
                                })()}

                                {/* Direction Route Polyline */}
                                {currentRoute && (
                                    <>
                                        {/* Show detailed walking route when walking navigation is active */}
                                        {selectedMechanic && location && (
                                            walkingNavState.isActive ? (
                                                <WalkingRoutePolyline
                                                    origin={{ latitude: location.latitude, longitude: location.longitude }}
                                                    destination={{ latitude: selectedMechanic.latitude, longitude: selectedMechanic.longitude }}
                                                    strokeColor="#007AFF"
                                                    strokeWidth={6}
                                                />
                                            ) : (
                                                <DirectionPolyline
                                                    origin={{ latitude: location.latitude, longitude: location.longitude }}
                                                    destination={{ latitude: selectedMechanic.latitude, longitude: selectedMechanic.longitude }}
                                                    mode="DRIVING"
                                                    strokeColor="#007AFF"
                                                    strokeWidth={8}
                                                />
                                            )
                                        )}
                                    </>
                                )}
                            </MapView>

                            {/* Location Info Panel - On top of map */}
                            <View style={styles.mapLocationPanel}>
                                <View style={styles.locationIcon}>
                                    <Text style={styles.locationIconText}>📍</Text>
                                </View>
                                <View style={styles.locationDetails}>
                                    <Text style={styles.locationTitle}>Your Location</Text>
                                    <Text style={styles.locationCoords}>
                                        {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                                    </Text>
                                </View>
                                <View style={styles.mechanicsCount}>
                                    <Text style={styles.mechanicsCountText}>
                                        {mechanics.length} {mechanics.length === 1 ? 'mechanic' : 'mechanics'} nearby
                                    </Text>
                                </View>
                            </View>

                        </View>
                    ) : (
                        <MechanicList
                            mechanics={mechanics}
                            loading={mechanicsLoading}
                            hasMorePages={hasMorePages}
                            onMechanicPress={handleMechanicPress}
                            onLoadMore={loadMoreMechanics}
                            onRefresh={refreshMechanics}
                        />
                    )}

                    {/* Show location error banner if there's an error but we have a fallback location */}
                    {locationError && (
                        <View style={styles.errorBanner}>
                            <Text style={styles.errorText}>
                                Using default location. {locationError}
                            </Text>
                            <TouchableOpacity onPress={handleRetryLocation} style={styles.retryButton}>
                                <Text style={styles.retryText}>Retry</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Mechanics loading indicator */}
                    {mechanicsLoading && mechanics.length === 0 && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color={Colors.light.PRIMARY} />
                            <Text style={styles.loadingText}>Searching for nearby mechanics...</Text>
                        </View>
                    )}

                    {/* No mechanics found indicator */}
                    {!mechanicsLoading && mechanics.length === 0 && !mechanicsError && (
                        <View style={styles.noMechanicsOverlay}>
                            <Text style={styles.noMechanicsIcon}>🔧</Text>
                            <Text style={styles.noMechanicsTitle}>No Mechanics Found</Text>
                            <Text style={styles.noMechanicsText}>
                                We couldn't find any registered mechanics in your area.
                            </Text>
                            <TouchableOpacity
                                onPress={() => location && fetchMechanics(location)}
                                style={styles.retryMechanicsButton}
                            >
                                <Text style={styles.retryMechanicsText}>Search Again</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </>
            ) : (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.light.PRIMARY} />
                    <Text style={styles.text}>
                        {isLoading ? 'Loading map...' : 'Unable to load location'}
                    </Text>
                    {locationError && !isLoading && (
                        <TouchableOpacity onPress={handleRetryLocation} style={styles.retryButton}>
                            <Text style={styles.retryText}>Retry Location</Text>
                        </TouchableOpacity>
                    )}
                    {!isLoading && (
                        <TouchableOpacity
                            onPress={() => {
                                console.log('Manual location request triggered');
                                handleRetryLocation();
                            }}
                            style={[styles.retryButton, { marginTop: SPACING.M }]}
                        >
                            <Text style={styles.retryText}>Get Location</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )
            }

            {/* Location Permission Prompt */}
            <LocationPermissionPrompt
                visible={showPermissionPrompt}
                onRequestPermission={requestLocationPermission}
                onDismiss={() => setShowPermissionPrompt(false)}
                onUseDefaultLocation={useDefaultLocation}
            />

            {/* Floating Chat Button - Moved to bottom right for better visibility */}
            <View style={styles.floatingChatContainer}>
                <FloatingChatButton onPress={() => router.push('/chat')} />
            </View>

            {/* Location Permission Prompt */}
            <LocationPermissionPrompt
                visible={showPermissionPrompt}
                onRequestPermission={requestLocationPermission}
                onDismiss={() => setShowPermissionPrompt(false)}
                onUseDefaultLocation={useDefaultLocation}
            />

            {/* Floating Chat Button - Moved to bottom right for better visibility */}
            <View style={styles.floatingChatContainer}>
                <FloatingChatButton onPress={() => router.push('/chat')} />
            </View>

            {/* Navigation Overlay - Show when navigation is active */}
            {showNavigationGuide && currentRoute && selectedMechanic && (
                <View style={styles.navigationOverlay}>
                    <View style={styles.navigationHeader}>
                        <Text style={styles.navigationTitle}>🚗 Navigation Active</Text>
                        <TouchableOpacity
                            onPress={() => setShowNavigationGuide(false)}
                            style={styles.navigationClose}
                        >
                            <Text style={styles.navigationCloseText}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Progress Indicator */}
                    <View style={styles.navigationProgress}>
                        <View style={styles.navigationProgressBar}>
                            <View style={[styles.navigationProgressFill, { width: `${userProgress}%` }]} />
                        </View>
                        <Text style={styles.navigationProgressText}>
                            {Math.round(userProgress)}% to {selectedMechanic.shop_name}
                        </Text>
                    </View>

                    {/* Current Step Display */}
                    {currentRoute.legs[0]?.steps && currentRoute.legs[0].steps[currentStepIndex] && (
                        <View style={styles.navigationStep}>
                            <View style={styles.navigationStepHeader}>
                                <Text style={styles.navigationStepNumber}>
                                    Step {currentStepIndex + 1} of {currentRoute.legs[0].steps.length}
                                </Text>
                                <Text style={styles.navigationStepDistance}>
                                    {currentRoute.legs[0].steps[currentStepIndex].distance.text}
                                </Text>
                            </View>
                            <Text style={styles.navigationStepInstruction}>
                                {currentRoute.legs[0].steps[currentStepIndex].instruction}
                            </Text>
                        </View>
                    )}

                    {/* Navigation Controls */}
                    <View style={styles.navigationOverlayControls}>
                        <TouchableOpacity
                            style={[styles.navigationButton, currentStepIndex === 0 && styles.navigationButtonDisabled]}
                            onPress={previousStep}
                            disabled={currentStepIndex === 0}
                        >
                            <Text style={styles.navigationButtonText}>←</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.navigationButton}
                            onPress={() => setShowNavigationGuide(false)}
                        >
                            <Text style={styles.navigationButtonText}>⏸️</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.navigationButton,
                                currentStepIndex >= (currentRoute.legs[0]?.steps?.length || 0) - 1 && styles.navigationButtonDisabled
                            ]}
                            onPress={nextStep}
                            disabled={currentStepIndex >= (currentRoute.legs[0]?.steps?.length || 0) - 1}
                        >
                            <Text style={styles.navigationButtonText}>→</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Route Options Modal */}
            <Modal
                visible={showRouteModal}
                transparent={true}
                animationType="none"
                onRequestClose={closeRouteModal}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        onPress={closeRouteModal}
                        activeOpacity={1}
                    />
                    <Animated.View
                        style={[
                            styles.modalContent,
                            {
                                transform: [{
                                    translateY: slideAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [Dimensions.get('window').height, 0]
                                    })
                                }]
                            }
                        ]}
                    >
                        {/* Modal Handle */}
                        <View style={styles.modalHandle}>
                            <View style={styles.modalHandleBar} />
                        </View>

                        <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
                            {/* Route Information */}
                            {currentRoute && selectedMechanic && (
                                <View style={styles.routeInfoSection}>
                                    <Text style={styles.routeInfoTitle}>🚗 Route to {selectedMechanic.shop_name}</Text>
                                    <View style={styles.routeInfoRow}>
                                        <Text style={styles.routeInfoLabel}>Distance:</Text>
                                        <Text style={styles.routeInfoValue}>
                                            {currentRoute.legs[0]?.distance?.text || 'N/A'}
                                        </Text>
                                    </View>
                                    <View style={styles.routeInfoRow}>
                                        <Text style={styles.routeInfoLabel}>Duration:</Text>
                                        <Text style={styles.routeInfoValue}>
                                            {currentRoute.legs[0]?.duration?.text || 'N/A'}
                                        </Text>
                                    </View>
                                    {currentRoute.legs[0]?.duration_in_traffic && (
                                        <View style={styles.routeInfoRow}>
                                            <Text style={styles.routeInfoLabel}>With Traffic:</Text>
                                            <Text style={styles.routeInfoValue}>
                                                {currentRoute.legs[0].duration_in_traffic.text}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            )}

                            {/* Direction Mode Selector */}
                            <View style={styles.modalSection}>
                                <Text style={styles.modalSectionTitle}>Route Mode</Text>
                                <View style={styles.directionModeButtons}>
                                    <TouchableOpacity
                                        style={[
                                            styles.directionModeButton,
                                            getPreferences().mode === 'driving' && styles.directionModeButtonActive
                                        ]}
                                        onPress={() => handleDirectionModeChange('driving')}
                                    >
                                        <Text style={[
                                            styles.directionModeButtonText,
                                            getPreferences().mode === 'driving' && styles.directionModeButtonTextActive
                                        ]}>
                                            🚗 Driving
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[
                                            styles.directionModeButton,
                                            getPreferences().mode === 'walking' && styles.directionModeButtonActive
                                        ]}
                                        onPress={() => handleDirectionModeChange('walking')}
                                    >
                                        <Text style={[
                                            styles.directionModeButtonText,
                                            getPreferences().mode === 'walking' && styles.directionModeButtonTextActive
                                        ]}>
                                            🚶 Walking
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Navigation Guide */}
                            {currentRoute && selectedMechanic && (
                                <View style={styles.modalSection}>
                                    <Text style={styles.modalSectionTitle}>Navigation Guide</Text>

                                    {/* Progress Bar */}
                                    <View style={styles.progressContainer}>
                                        <View style={styles.progressBar}>
                                            <View style={[styles.progressFill, { width: `${userProgress}%` }]} />
                                        </View>
                                        <Text style={styles.progressText}>{Math.round(userProgress)}% Complete</Text>
                                    </View>

                                    {/* Current Step */}
                                    {currentRoute.legs[0]?.steps && currentRoute.legs[0].steps[currentStepIndex] && (
                                        <View style={styles.currentStepContainer}>
                                            <View style={styles.stepHeader}>
                                                <Text style={styles.stepNumber}>Step {currentStepIndex + 1}</Text>
                                                <Text style={styles.stepDistance}>
                                                    {currentRoute.legs[0].steps[currentStepIndex].distance.text}
                                                </Text>
                                            </View>
                                            <Text style={styles.stepInstruction}>
                                                {currentRoute.legs[0].steps[currentStepIndex].instruction}
                                            </Text>
                                        </View>
                                    )}

                                    {/* Navigation Controls */}
                                    <View style={styles.navigationControls}>
                                        <TouchableOpacity
                                            style={[styles.navButton, currentStepIndex === 0 && styles.navButtonDisabled]}
                                            onPress={previousStep}
                                            disabled={currentStepIndex === 0}
                                        >
                                            <Text style={styles.navButtonText}>← Previous</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.startNavButton}
                                            onPress={startNavigation}
                                        >
                                            <Text style={styles.startNavButtonText}>🚗 Start Navigation</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={[
                                                styles.navButton,
                                                currentStepIndex >= (currentRoute.legs[0]?.steps?.length || 0) - 1 && styles.navButtonDisabled
                                            ]}
                                            onPress={nextStep}
                                            disabled={currentStepIndex >= (currentRoute.legs[0]?.steps?.length || 0) - 1}
                                        >
                                            <Text style={styles.navButtonText}>Next →</Text>
                                        </TouchableOpacity>
                                    </View>

                                    {/* Walking Navigation Button */}
                                    <View style={styles.walkingNavContainer}>
                                        <WalkingNavigationButton
                                            onPress={handleStartWalkingNavigation}
                                            disabled={!currentRoute || !selectedMechanic}
                                            isActive={walkingNavState.isActive}
                                        />
                                    </View>
                                </View>
                            )}

                            {/* Action Buttons */}
                            {selectedMechanic && (
                                <View style={styles.modalSection}>
                                    <Text style={styles.modalSectionTitle}>Contact Options</Text>
                                    <View style={styles.actionButtons}>
                                        {selectedMechanic.phone_number && (
                                            <TouchableOpacity
                                                style={styles.actionButton}
                                                onPress={() => handleCallMechanic(selectedMechanic.phone_number!)}
                                            >
                                                <Text style={styles.actionButtonText}>📞 Call</Text>
                                            </TouchableOpacity>
                                        )}
                                        <TouchableOpacity
                                            style={styles.actionButton}
                                            onPress={() => handleSendSMS(selectedMechanic.phone_number || '')}
                                        >
                                            <Text style={styles.actionButtonText}>💬 SMS</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}

                            {/* Action Buttons */}
                            <View style={styles.modalSection}>
                                <View style={styles.modalActionButtons}>
                                    <TouchableOpacity
                                        style={styles.hideButton}
                                        onPress={hideRouteModal}
                                    >
                                        <Text style={styles.hideButtonText}>Hide</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.closeButton}
                                        onPress={closeRouteModal}
                                    >
                                        <Text style={styles.closeButtonText}>Close Route</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </ScrollView>
                    </Animated.View>
                </View>
            </Modal>

            {/* Destination Picker Modal */}
            <Modal
                visible={showDestinationPicker}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowDestinationPicker(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        onPress={() => setShowDestinationPicker(false)}
                        activeOpacity={1}
                    />
                    <View style={styles.destinationPickerContent}>
                        <View style={styles.destinationPickerHeader}>
                            <Text style={styles.destinationPickerTitle}>Select Destination</Text>
                            <TouchableOpacity
                                onPress={() => setShowDestinationPicker(false)}
                                style={styles.destinationPickerClose}
                            >
                                <Text style={styles.destinationPickerCloseText}>✕</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.destinationPickerList}>
                            {mechanics.map((mechanic, index) => (
                                <TouchableOpacity
                                    key={mechanic.id || index}
                                    style={styles.destinationPickerItem}
                                    onPress={() => handleDestinationSelect(mechanic)}
                                >
                                    <View style={styles.destinationPickerItemIcon}>
                                        <Text style={styles.destinationPickerItemIconText}>🔧</Text>
                                    </View>
                                    <View style={styles.destinationPickerItemContent}>
                                        <Text style={styles.destinationPickerItemName}>{mechanic.shop_name}</Text>
                                        <Text style={styles.destinationPickerItemAddress}>{mechanic.location || 'No address'}</Text>
                                    </View>
                                    <View style={styles.destinationPickerItemArrow}>
                                        <Text style={styles.destinationPickerItemArrowText}>→</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Walking Navigation Overlay */}
            <WalkingNavigationOverlay
                visible={showWalkingNavigation}
                navigationState={walkingNavState}
                walkingSteps={walkingSteps}
                onClose={handleCloseWalkingNavigation}
                onSkipStep={skipWalkingStep}
                onPreviousStep={goToPreviousWalkingStep}
                onStopNavigation={handleStopWalkingNavigation}
            />
        </SafeAreaView >
    );
};

export default ExploreScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.BACKGROUND,
    },
    map: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: PADDING.SCREEN,
    },
    text: {
        fontSize: FONT_SIZES.L,
        color: Colors.light.TEXT,
        marginTop: SPACING.M,
        textAlign: 'center',
    },
    viewToggleContainer: {
        flexDirection: 'row',
        backgroundColor: '#f0f0f0',
        margin: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.XS,
    },
    viewToggleButton: {
        flex: 1,
        paddingVertical: SPACING.S,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.S,
        alignItems: 'center',
    },
    viewToggleActive: {
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    viewToggleText: {
        fontSize: FONT_SIZES.M,
        fontWeight: '500',
        color: '#666',
    },
    viewToggleTextActive: {
        color: '#007AFF',
        fontWeight: '600',
    },
    locationInfoPanel: {
        position: 'absolute',
        bottom: SPACING.L,
        left: SPACING.L,
        right: SPACING.L,
        backgroundColor: '#fff',
        borderRadius: BORDER_RADIUS.L,
        padding: SPACING.M,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        zIndex: 5,
    },

    errorBanner: {
        position: 'absolute',
        top: 100,
        left: SPACING.L,
        right: SPACING.L,
        backgroundColor: '#ffebee',
        padding: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 5,
    },
    errorText: {
        fontSize: FONT_SIZES.S,
        color: '#c62828',
        flex: 1,
        marginRight: SPACING.S,
    },
    retryButton: {
        backgroundColor: Colors.light.PRIMARY,
        paddingHorizontal: SPACING.M,
        paddingVertical: SPACING.XS,
        borderRadius: BORDER_RADIUS.S,
    },
    retryText: {
        color: '#fff',
        fontSize: FONT_SIZES.S,
        fontWeight: '600',
    },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 15,
    },
    loadingText: {
        marginTop: SPACING.M,
        fontSize: FONT_SIZES.L,
        color: Colors.light.TEXT,
        textAlign: 'center',
    },
    noMechanicsOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: PADDING.SCREEN,
        zIndex: 10,
    },
    noMechanicsIcon: {
        fontSize: isSmallScreen ? 40 : 48,
        marginBottom: SPACING.L,
    },
    noMechanicsTitle: {
        fontSize: FONT_SIZES.XXL,
        fontWeight: '600',
        color: Colors.light.TEXT,
        marginBottom: SPACING.M,
        textAlign: 'center',
    },
    noMechanicsText: {
        fontSize: FONT_SIZES.L,
        color: Colors.light.TEXT,
        opacity: 0.7,
        textAlign: 'center',
        lineHeight: FONT_SIZES.L * 1.4,
        marginBottom: SPACING.L,
    },
    retryMechanicsButton: {
        backgroundColor: Colors.light.PRIMARY,
        paddingHorizontal: SPACING.L,
        paddingVertical: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
    },
    retryMechanicsText: {
        color: '#fff',
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
    },
    floatingChatContainer: {
        position: 'absolute',
        top: '80%',
        right: SPACING.L,
        zIndex: 10,
    },
    floatingRouteContainer: {
        position: 'absolute',
        top: '70%',
        right: SPACING.L,
        zIndex: 10,
    },
    floatingRouteButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    floatingRouteButtonText: {
        fontSize: 24,
    },
    // Route Input Styles
    routeInputContainer: {
        backgroundColor: '#fff',
        margin: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.S,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    routeInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.XS,
    },
    routeInputIcon: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.S,
    },
    routeInputIconText: {
        fontSize: 14,
    },
    routeInputContent: {
        flex: 1,
    },
    routeInputLabel: {
        fontSize: FONT_SIZES.XS,
        color: '#666',
        marginBottom: SPACING.XS,
    },
    routeInputValue: {
        fontSize: FONT_SIZES.S,
        color: '#333',
        fontWeight: '500',
    },
    routeInputDivider: {
        alignItems: 'center',
        paddingVertical: SPACING.XS,
    },
    routeInputDividerLine: {
        width: 2,
        height: 20,
        backgroundColor: '#ddd',
    },
    routeInputArrow: {
        paddingHorizontal: SPACING.S,
    },
    routeInputArrowText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
    },
    mapContainer: {
        flex: 1,
    },
    mapLocationPanel: {
        position: 'absolute',
        top: SPACING.L,
        left: SPACING.L,
        right: SPACING.L,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: BORDER_RADIUS.L,
        padding: SPACING.M,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        zIndex: 5,
    },
    locationIcon: {
        width: isSmallScreen ? 28 : 32,
        height: isSmallScreen ? 28 : 32,
        borderRadius: isSmallScreen ? 14 : 16,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.M,
    },
    locationIconText: {
        fontSize: isSmallScreen ? 14 : 16,
    },
    locationDetails: {
        flex: 1,
    },
    locationTitle: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        color: '#333',
        marginBottom: SPACING.XS,
    },
    locationCoords: {
        fontSize: FONT_SIZES.S,
        color: '#666',
    },
    mechanicsCount: {
        backgroundColor: '#f0f8ff',
        paddingHorizontal: SPACING.S,
        paddingVertical: SPACING.XS,
        borderRadius: BORDER_RADIUS.M,
    },
    mechanicsCountText: {
        fontSize: FONT_SIZES.S,
        color: '#007AFF',
        fontWeight: '500',
    },

    directionModeButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: SPACING.S,
    },
    directionModeButton: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        paddingVertical: SPACING.S,
        paddingHorizontal: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
        justifyContent: 'center',
    },
    directionModeButtonActive: {
        backgroundColor: '#007AFF',
    },
    directionModeButtonText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        fontWeight: '500',
    },
    directionModeButtonTextActive: {
        color: '#fff',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        flex: 1,
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: BORDER_RADIUS.XL,
        borderTopRightRadius: BORDER_RADIUS.XL,
        maxHeight: '80%',
        minHeight: '50%',
    },
    modalHandle: {
        alignItems: 'center',
        paddingVertical: SPACING.S,
    },
    modalHandleBar: {
        width: 40,
        height: 4,
        backgroundColor: '#ddd',
        borderRadius: 2,
    },
    modalScrollView: {
        paddingHorizontal: SPACING.L,
        paddingBottom: SPACING.L,
    },
    modalSection: {
        marginBottom: SPACING.L,
    },
    modalSectionTitle: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#333',
        marginBottom: SPACING.M,
    },
    routeInfoSection: {
        backgroundColor: '#f8f9fa',
        borderRadius: BORDER_RADIUS.L,
        padding: SPACING.M,
        marginBottom: SPACING.L,
    },
    routeInfoTitle: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#333',
        marginBottom: SPACING.M,
        textAlign: 'center',
    },
    routeInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.S,
    },
    routeInfoLabel: {
        fontSize: FONT_SIZES.M,
        color: '#666',
        fontWeight: '500',
    },
    routeInfoValue: {
        fontSize: FONT_SIZES.M,
        color: '#333',
        fontWeight: '600',
    },
    actionButtons: {
        flexDirection: 'row',
        gap: SPACING.M,
    },
    actionButton: {
        flex: 1,
        backgroundColor: '#007AFF',
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    modalActionButtons: {
        flexDirection: 'row',
        gap: SPACING.M,
    },
    hideButton: {
        flex: 1,
        backgroundColor: '#007AFF',
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    hideButtonText: {
        color: '#fff',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    closeButton: {
        flex: 1,
        backgroundColor: '#ff3b30',
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    closeButtonText: {
        color: '#fff',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },

    // Destination Picker Styles
    destinationPickerContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: BORDER_RADIUS.XL,
        borderTopRightRadius: BORDER_RADIUS.XL,
        maxHeight: '40%',
        minHeight: '20%',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    destinationPickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SPACING.S,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    destinationPickerTitle: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#333',
    },
    destinationPickerClose: {
        padding: SPACING.S,
    },
    destinationPickerCloseText: {
        fontSize: FONT_SIZES.L,
        color: '#666',
    },
    destinationPickerList: {
        padding: SPACING.M,
    },
    destinationPickerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.S,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    destinationPickerItemIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.M,
    },
    destinationPickerItemIconText: {
        fontSize: 16,
    },
    destinationPickerItemContent: {
        flex: 1,
    },
    destinationPickerItemName: {
        fontSize: FONT_SIZES.M,
        fontWeight: '500',
        color: '#333',
        marginBottom: SPACING.XS,
    },
    destinationPickerItemAddress: {
        fontSize: FONT_SIZES.S,
        color: '#666',
    },
    destinationPickerItemArrow: {
        paddingHorizontal: SPACING.S,
    },
    destinationPickerItemArrowText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
    },
    // Navigation Guide Styles
    progressContainer: {
        marginBottom: SPACING.M,
    },
    progressBar: {
        height: 8,
        backgroundColor: '#f0f0f0',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: SPACING.XS,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#007AFF',
        borderRadius: 4,
    },
    progressText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        textAlign: 'center',
    },
    currentStepContainer: {
        backgroundColor: '#f8f9fa',
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.M,
        marginBottom: SPACING.M,
    },
    stepHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.S,
    },
    stepNumber: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        color: '#007AFF',
    },
    stepDistance: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        backgroundColor: '#e3f2fd',
        paddingHorizontal: SPACING.S,
        paddingVertical: SPACING.XS,
        borderRadius: BORDER_RADIUS.S,
    },
    stepInstruction: {
        fontSize: FONT_SIZES.M,
        color: '#333',
        lineHeight: FONT_SIZES.M * 1.4,
    },
    navigationControls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: SPACING.S,
    },
    navButton: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        paddingVertical: SPACING.S,
        paddingHorizontal: SPACING.M,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    navButtonDisabled: {
        backgroundColor: '#f0f0f0',
        opacity: 0.5,
    },
    navButtonText: {
        fontSize: FONT_SIZES.S,
        color: '#666',
        fontWeight: '500',
    },
    startNavButton: {
        flex: 2,
        backgroundColor: '#007AFF',
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        borderRadius: BORDER_RADIUS.M,
        alignItems: 'center',
    },
    startNavButtonText: {
        fontSize: FONT_SIZES.M,
        color: '#fff',
        fontWeight: '600',
    },
    walkingNavContainer: {
        alignItems: 'center',
        marginTop: SPACING.M,
    },
    // Navigation Overlay Styles
    navigationOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 20,
    },
    navigationHeader: {
        position: 'absolute',
        top: 50,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.L,
        paddingVertical: SPACING.M,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
    },
    navigationTitle: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#333',
    },
    navigationClose: {
        padding: SPACING.S,
    },
    navigationCloseText: {
        fontSize: FONT_SIZES.L,
        color: '#666',
    },
    navigationProgress: {
        position: 'absolute',
        top: 120,
        left: SPACING.L,
        right: SPACING.L,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: BORDER_RADIUS.M,
        padding: SPACING.M,
    },
    navigationProgressBar: {
        height: 12,
        backgroundColor: '#f0f0f0',
        borderRadius: 6,
        overflow: 'hidden',
        marginBottom: SPACING.S,
    },
    navigationProgressFill: {
        height: '100%',
        backgroundColor: '#007AFF',
        borderRadius: 6,
    },
    navigationProgressText: {
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
        color: '#333',
        textAlign: 'center',
    },
    navigationStep: {
        position: 'absolute',
        top: 200,
        left: SPACING.L,
        right: SPACING.L,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: BORDER_RADIUS.L,
        padding: SPACING.L,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    navigationStepHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.M,
    },
    navigationStepNumber: {
        fontSize: FONT_SIZES.L,
        fontWeight: '600',
        color: '#007AFF',
    },
    navigationStepDistance: {
        fontSize: FONT_SIZES.M,
        color: '#666',
        backgroundColor: '#e3f2fd',
        paddingHorizontal: SPACING.M,
        paddingVertical: SPACING.S,
        borderRadius: BORDER_RADIUS.M,
    },
    navigationStepInstruction: {
        fontSize: FONT_SIZES.L,
        color: '#333',
        lineHeight: FONT_SIZES.L * 1.4,
        textAlign: 'center',
    },
    navigationOverlayControls: {
        position: 'absolute',
        bottom: 100,
        left: SPACING.L,
        right: SPACING.L,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: SPACING.M,
    },
    navigationButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    navigationButtonDisabled: {
        opacity: 0.5,
    },
    navigationButtonText: {
        fontSize: FONT_SIZES.L,
        color: '#333',
    },

})