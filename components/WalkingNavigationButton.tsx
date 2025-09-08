import { BORDER_RADIUS, FONT_SIZES, SPACING } from '@/utils/responsive';
import React from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface WalkingNavigationButtonProps {
    onPress: () => void;
    disabled?: boolean;
    isActive?: boolean;
}

export const WalkingNavigationButton: React.FC<WalkingNavigationButtonProps> = ({
    onPress,
    disabled = false,
    isActive = false,
}) => {
    return (
        <TouchableOpacity
            style={[
                styles.button,
                disabled && styles.buttonDisabled,
                isActive && styles.buttonActive,
            ]}
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.8}
        >
            <View style={styles.buttonContent}>
                <Text style={styles.buttonIcon}>
                    {isActive ? '🚶‍♂️' : '🚶'}
                </Text>
                <Text style={[
                    styles.buttonText,
                    disabled && styles.buttonTextDisabled,
                    isActive && styles.buttonTextActive,
                ]}>
                    {isActive ? 'Walking Active' : 'Start Walking'}
                </Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        backgroundColor: '#28a745',
        borderRadius: BORDER_RADIUS.L,
        paddingVertical: SPACING.M,
        paddingHorizontal: SPACING.L,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
        minWidth: 120,
    },
    buttonActive: {
        backgroundColor: '#007AFF',
    },
    buttonDisabled: {
        backgroundColor: '#6c757d',
        opacity: 0.6,
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACING.S,
    },
    buttonIcon: {
        fontSize: FONT_SIZES.L,
    },
    buttonText: {
        color: '#fff',
        fontSize: FONT_SIZES.M,
        fontWeight: '600',
    },
    buttonTextActive: {
        color: '#fff',
    },
    buttonTextDisabled: {
        color: '#fff',
        opacity: 0.7,
    },
});
