import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

interface StaticUserLocationMarkerProps {
    coordinate: {
        latitude: number;
        longitude: number;
    };
}

export const StaticUserLocationMarker: React.FC<StaticUserLocationMarkerProps> = ({ coordinate }) => {
    return (
        <Marker
            coordinate={coordinate}
            title="Your Location"
            description="You are here"
            anchor={{ x: 0.5, y: 0.5 }}
        >
            <View style={styles.markerContainer}>
                {/* Simple static dot */}
                <View style={styles.staticDot}>
                    <View style={styles.innerDot} />
                </View>

                {/* Simple label */}
                <View style={styles.labelContainer}>
                    <Text style={styles.labelText}>YOU</Text>
                </View>
            </View>
        </Marker>
    );
};

const styles = StyleSheet.create({
    markerContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    staticDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#007AFF',
        borderWidth: 3,
        borderColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 4,
    },
    innerDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#fff',
    },
    labelContainer: {
        backgroundColor: '#007AFF',
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#fff',
    },
    labelText: {
        fontSize: 10,
        color: '#fff',
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
});
