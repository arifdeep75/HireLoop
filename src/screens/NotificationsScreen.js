import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import PrimaryButton from '../components/profile/PrimaryButton';
import colors from '../constants/colors';
import { apiFetch } from '../lib/api';

function formatDateTime(value) {
  if (!value) {
    return '';
  }

  const text = String(value);
  return text.length >= 16
    ? `${text.slice(0, 10)} ${text.slice(11, 16)}`
    : text.slice(0, 10);
}

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
];

export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/notifications');
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  const markRead = async (notification) => {
    if (notification.isRead || busy) {
      return;
    }

    setBusy(true);

    try {
      await apiFetch(`/api/notifications/${notification.id}/read`, {
        method: 'PATCH',
      });
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((previous) => Math.max(previous - 1, 0));
    } catch (error) {
      Alert.alert('Could Not Update Notification', error.message);
    } finally {
      setBusy(false);
    }
  };

  const markAllRead = async () => {
    if (busy || unreadCount === 0) {
      return;
    }

    setBusy(true);

    try {
      await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      Alert.alert('Could Not Update Notifications', error.message);
    } finally {
      setBusy(false);
    }
  };

  const visibleNotifications =
    filter === 'unread'
      ? notifications.filter((notification) => !notification.isRead)
      : notifications;

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.background}
      />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity
          style={styles.markAllButton}
          onPress={markAllRead}
          disabled={busy || unreadCount === 0}
        >
          <Text
            style={[
              styles.markAllText,
              (busy || unreadCount === 0) && styles.markAllTextDisabled,
            ]}
          >
            Mark all read
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading notifications…</Text>
        </View>
      ) : loadError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{loadError}</Text>
          <PrimaryButton
            label="Try Again"
            onPress={() => {
              setLoading(true);
              setLoadError('');
              load();
            }}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <>
          <View style={styles.filterRow}>
            {FILTERS.map((item) => {
              const active = item.value === filter;

              return (
                <TouchableOpacity
                  key={item.value}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setFilter(item.value)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {item.label}
                    {item.value === 'unread' && unreadCount > 0
                      ? ` (${unreadCount})`
                      : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={refresh} />
            }
          >
            {visibleNotifications.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  {filter === 'unread'
                    ? 'No unread notifications'
                    : 'No notifications yet'}
                </Text>
                <Text style={styles.emptyText}>
                  {filter === 'unread'
                    ? "You're all caught up."
                    : 'Updates about applications, job posts and companies will appear here.'}
                </Text>
              </View>
            ) : (
              visibleNotifications.map((notification) => (
                <TouchableOpacity
                  key={notification.id}
                  style={[
                    styles.card,
                    !notification.isRead && styles.cardUnread,
                  ]}
                  onPress={() => markRead(notification)}
                  activeOpacity={notification.isRead ? 1 : 0.7}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.dot,
                        notification.isRead && styles.dotRead,
                      ]}
                    />
                    <Text
                      style={[
                        styles.message,
                        !notification.isRead && styles.messageUnread,
                      ]}
                    >
                      {notification.message}
                    </Text>
                  </View>
                  <Text style={styles.date}>
                    {formatDateTime(notification.createdAt)}
                  </Text>
                </TouchableOpacity>
              ))
            )}

            <View style={styles.bottomSpace} />
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 14,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: colors.primary,
    fontSize: 26,
    lineHeight: 28,
    marginTop: -2,
  },
  headerTitle: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  markAllButton: {
    minWidth: 86,
    alignItems: 'flex-end',
  },
  markAllText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  markAllTextDisabled: {
    color: colors.secondaryText,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  loadingText: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 12,
  },
  errorText: {
    color: colors.secondaryText,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 18,
    minWidth: 150,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  filterChip: {
    backgroundColor: colors.white,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: colors.white,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    alignItems: 'center',
  },
  emptyTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 9,
  },
  cardUnread: {
    borderColor: '#B9C9BE',
    backgroundColor: '#FBFCF9',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2F6B4F',
    marginTop: 5,
    marginRight: 9,
  },
  dotRead: {
    backgroundColor: colors.border,
  },
  message: {
    flex: 1,
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
  },
  messageUnread: {
    color: colors.primary,
    fontWeight: '600',
  },
  date: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 7,
    marginLeft: 17,
  },
  bottomSpace: {
    height: 24,
  },
});
