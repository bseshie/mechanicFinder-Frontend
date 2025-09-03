import { DirectionPolyline } from '@/components/DirectionRoute';
import FloatingChatButton from '@/components/FloatingChatButton/FloatingChatButton';
import { LocationPermissionPrompt } from '@/components/LocationPermissionPrompt';
import { MechanicList } from '@/components/MechanicList';
import { MechanicMarker } from '@/components/MechanicMarker';
import { StaticUserLocationMarker } from '@/components/StaticUserLocationMarker';
import { Colors } from '@/constants/Colors';
import { useDirection } from '@/hooks/useDirection';
import { useLocation } from '@/hooks/useLocation';
import { useMechanics } from '@/hooks/useMechanics';
import {
    BORDER_RADIUS,
    FONT_SIZES,
    PADDING,
    SPACING,
    getSafeAreaInsets,
    isSmallScreen
} from '@/utils/responsive';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import AppBar from '../../components/AppBar/AppBar';

const ExploreScreen = () => {
    const router = useRouter();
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
    const lastFetchedLocation = useRef<string | null>(null);
    const hasAutoSelected = useRef<boolean>(false);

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
        getDirectionsForMechanic
    } = useDirection();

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
                hasAutoSelected.current = false; // Reset auto-selection flag for new search
                fetchMechanics(location);
            } else {
                console.log('ExploreScreen - Already fetched mechanics for this location, skipping');
            }
        }
    }, [location, mechanicsLoading]);

    // Get directions to all mechanics when mechanics are loaded
    useEffect(() => {
        if (location && mechanics.length > 0 && !directionsLoading) {
            // Get directions to top 5 mechanics for quick access
            getDirectionsToMechanics(location, mechanics.slice(0, 5)).then((directions) => {
                console.log('ExploreScreen - Got directions to', directions.length, 'mechanics');

                // Automatically select the closest mechanic (first in the sorted list)
                if (directions.length > 0 && !selectedMechanic && !hasAutoSelected.current) {
                    const closestMechanic = mechanics[0]; // Mechanics are sorted by distance
                    const closestDirection = directions.find(d => d.mechanic.id === closestMechanic.id);

                    if (closestDirection) {
                        console.log('ExploreScreen - Auto-selecting closest mechanic:', closestMechanic.shop_name);
                        selectMechanic(closestMechanic, location);
                        hasAutoSelected.current = true; // Mark as auto-selected to prevent infinite loop
                    }
                }
            });
        }
    }, [location, mechanics, directionsLoading, getDirectionsToMechanics, selectedMechanic]);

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
        hasAutoSelected.current = false; // Reset auto-selection flag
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

        if (!location) {
            Alert.alert('Location Required', 'Please enable location services to get directions.');
            return;
        }

        try {
            // Check if we already have directions for this mechanic
            const existingDirection = availableDirections.find(d => d.mechanic.id === mechanic.id);

            if (existingDirection) {
                // Use existing directions - faster switching
                console.log('ExploreScreen - Using cached directions for:', mechanic.shop_name);
                selectMechanic(mechanic, location);

                // Show quick switch alert
                const alertButtons: any[] = [
                    { text: 'OK' },
                    { text: '💬 SMS', onPress: () => handleSendSMS(mechanic.phone_number!) }
                ];

                if (mechanic.phone_number) {
                    alertButtons.push({
                        text: '📞 Call',
                        onPress: () => handleCallMechanic(mechanic.phone_number!)
                    });
                }

                Alert.alert(
                    'Route Updated',
                    `You're now navigating to ${mechanic.shop_name}\n\nIt's ${existingDirection.distanceText} away\nEstimated travel time: ${existingDirection.durationText}`,
                    alertButtons
                );
            } else {
                // Get fresh directions for this mechanic
                console.log('ExploreScreen - Getting fresh directions for:', mechanic.shop_name);
                const mechanicDirection = await getDirectionsToMechanic(location, mechanic);

                if (mechanicDirection) {
                    selectMechanic(mechanic, location);

                    // Show success alert with options
                    const alertButtons: any[] = [
                        { text: 'OK' },
                        { text: '💬 SMS', onPress: () => handleSendSMS(mechanic.phone_number!) }
                    ];

                    if (mechanic.phone_number) {
                        alertButtons.push({
                            text: '📞 Call',
                            onPress: () => handleCallMechanic(mechanic.phone_number!)
                        });
                    }

                    Alert.alert(
                        'Route Found',
                        `Great! Here's your route to ${mechanic.shop_name}\n\nIt's ${mechanicDirection.distanceText} away\nEstimated travel time: ${mechanicDirection.durationText}`,
                        alertButtons
                    );
                } else {
                    Alert.alert('Route Not Found', 'Sorry, we couldn\'t find a route to this mechanic. Please try again or select a different mechanic.');
                }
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
                            <MapView
                                style={styles.map}
                                provider={PROVIDER_GOOGLE}
                                region={location}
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
                                <DirectionPolyline route={currentRoute} />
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

                            {/* Direction Mode Selector */}
                            <View style={styles.directionModePanel}>
                                <Text style={styles.directionModeTitle}>Route Mode</Text>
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
            )}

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
        </SafeAreaView>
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
    directionModePanel: {
        position: 'absolute',
        top: SPACING.L + 80, // Below location panel
        left: SPACING.L,
        right: SPACING.L,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: BORDER_RADIUS.L,
        padding: SPACING.M,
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
    directionModeTitle: {
        fontSize: FONT_SIZES.S,
        fontWeight: '600',
        color: '#333',
        marginBottom: SPACING.S,
        textAlign: 'center',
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

})