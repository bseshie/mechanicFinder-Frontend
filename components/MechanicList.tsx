import { Mechanic } from '@/types/mechanic';
import { formatDistance } from '@/utils/distanceCalculation';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface MechanicListProps {
  mechanics: Mechanic[];
  loading: boolean;
  hasMorePages: boolean;
  onMechanicPress: (mechanic: Mechanic) => void;
  onLoadMore: () => void;
  onRefresh: () => void;
}

export const MechanicList: React.FC<MechanicListProps> = ({
  mechanics,
  loading,
  hasMorePages,
  onMechanicPress,
  onLoadMore,
  onRefresh,
}) => {
  const handleDirectCall = async (phoneNumber: string) => {
    try {
      // Clean the phone number (remove all non-digit characters except +)
      let cleanPhoneNumber = phoneNumber.replace(/[^\d+]/g, '');

      // Create the tel: URL and redirect directly
      const phoneUrl = `tel:${cleanPhoneNumber}`;
      await Linking.openURL(phoneUrl);

    } catch (error) {
      console.error('Error making phone call:', error);
      Alert.alert('Call Failed', 'Unable to make the phone call. Please try calling manually.');
    }
  };

  const renderMechanic = ({ item, index }: { item: Mechanic; index: number }) => {
    // Validate distance and format it
    const distance = typeof item.distance_km === 'number' && !isNaN(item.distance_km)
      ? item.distance_km
      : 0;

    const formattedDistance = formatDistance(distance);

    // Show ranking for top 3 closest mechanics
    const showRanking = index < 3;
    const getRankingEmoji = (index: number) => {
      switch (index) {
        case 0: return '🥇';
        case 1: return '🥈';
        case 2: return '🥉';
        default: return '';
      }
    };

    return (
      <TouchableOpacity
        style={styles.mechanicItem}
        onPress={() => onMechanicPress(item)}
      >
        <View style={styles.mechanicIcon}>
          <Ionicons name="construct" size={24} color="#007AFF" />
          {showRanking && (
            <View style={styles.rankingBadge}>
              <Text style={styles.rankingText}>{getRankingEmoji(index)}</Text>
            </View>
          )}
        </View>
        <View style={styles.mechanicInfo}>
          <Text style={styles.shopName}>{item.shop_name || 'Mechanic Shop'}</Text>
          <View style={styles.mechanicDetails}>
            <Text style={styles.distance}>📍 {formattedDistance} away</Text>
            {item.phone_number && (
              <Text style={styles.phoneNumber}>📞 {item.phone_number}</Text>
            )}
            {item.rating && item.user_ratings_total && (
              <Text style={styles.rating}>⭐ {item.rating.toFixed(1)} ({item.user_ratings_total} reviews)</Text>
            )}
          </View>
        </View>
        <View style={styles.actionButtons}>
          {item.phone_number && (
            <TouchableOpacity
              style={styles.callButton}
              onPress={(e) => {
                e.stopPropagation();
                handleDirectCall(item.phone_number!);
              }}
            >
              <Ionicons name="call" size={20} color="#007AFF" />
            </TouchableOpacity>
          )}
          {item.phone_number && (
            <TouchableOpacity
              style={styles.smsButton}
              onPress={(e) => {
                e.stopPropagation();
                Linking.openURL(`sms:${item.phone_number}`);
              }}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#007AFF" />
            </TouchableOpacity>
          )}
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (!hasMorePages) return null;

    return (
      <View style={styles.footer}>
        {loading ? (
          <ActivityIndicator size="small" color="#007AFF" />
        ) : (
          <TouchableOpacity style={styles.loadMoreButton} onPress={onLoadMore}>
            <Text style={styles.loadMoreText}>Load More</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="construct-outline" size={48} color="#ccc" />
      <Text style={styles.emptyText}>No mechanics found nearby</Text>
      <Text style={styles.emptySubtext}>Try adjusting your location or search area</Text>
    </View>
  );

  return (
    <FlatList
      data={mechanics}
      renderItem={renderMechanic}
      keyExtractor={(item, index) => item.id ? item.id.toString() : `${item.latitude}-${item.longitude}-${index}`}
      ListFooterComponent={renderFooter}
      ListEmptyComponent={renderEmpty}
      onRefresh={onRefresh}
      refreshing={loading && mechanics.length === 0}
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  contentContainer: {
    flexGrow: 1,
  },
  mechanicItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  mechanicIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  rankingBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FFD700',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  rankingText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  mechanicInfo: {
    flex: 1,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  mechanicDetails: {
    gap: 2,
  },
  distance: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  phoneNumber: {
    fontSize: 14,
    color: '#666',
  },
  rating: {
    fontSize: 14,
    color: '#FF9500',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  callButton: {
    padding: 8,
  },
  smsButton: {
    padding: 8,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  loadMoreButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  loadMoreText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
}); 