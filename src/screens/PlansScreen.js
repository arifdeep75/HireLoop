import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import PrimaryButton from '../components/profile/PrimaryButton';

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  BDT: '৳',
  INR: '₹',
};

function formatPrice(priceCents, currency) {
  if (!priceCents) {
    return 'Free';
  }

  const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
  const amount = priceCents / 100;

  return `${symbol}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

function formatInterval(interval) {
  return interval === 'year' ? 'year' : 'month';
}

function formatDate(value) {
  if (!value) {
    return '';
  }

  const text = String(value);
  return text.length >= 10 ? text.slice(0, 10) : text;
}

function StatusChip({ status }) {
  const meta =
    status === 'active'
      ? { label: 'Active', background: '#DDEBE2', color: '#2F6B4F' }
      : status === 'past_due'
        ? { label: 'Past due', background: '#F3E8C8', color: '#8A6A16' }
        : { label: status, background: '#EFEDE4', color: '#777777' };

  return (
    <View style={[styles.statusChip, { backgroundColor: meta.background }]}>
      <Text style={[styles.statusChipText, { color: meta.color }]}>
        {meta.label}
      </Text>
    </View>
  );
}

export default function PlansScreen({ navigation }) {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyPlanId, setBusyPlanId] = useState(null);
  const [canceling, setCanceling] = useState(false);

  const load = useCallback(async () => {
    try {
      const [plansData, meData] = await Promise.all([
        apiFetch('/api/subscriptions/plans'),
        apiFetch('/api/subscriptions/me'),
      ]);

      setPlans(plansData.plans ?? []);
      setSubscription(meData.subscription ?? null);
      setPayments(meData.payments ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load plans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const choosePlan = async (plan) => {
    if (busyPlanId || canceling) {
      return;
    }

    setBusyPlanId(plan.id);

    try {
      const result = await apiFetch('/api/subscriptions/checkout', {
        method: 'POST',
        body: { planId: plan.id },
      });

      if (result.url) {
        const opened = await Linking.canOpenURL(result.url).catch(() => false);

        if (opened) {
          await Linking.openURL(result.url);
        } else {
          Alert.alert(
            'Could Not Open Checkout',
            'Your device could not open the payment page.'
          );
        }
        return;
      }

      await load();
    } catch (error) {
      Alert.alert('Could Not Change Plan', error.message);
    } finally {
      setBusyPlanId(null);
    }
  };

  const doCancel = async () => {
    setCanceling(true);

    try {
      await apiFetch('/api/subscriptions/cancel', { method: 'POST' });
      await load();
    } catch (error) {
      Alert.alert('Could Not Cancel Plan', error.message);
    } finally {
      setCanceling(false);
    }
  };

  const confirmCancel = () => {
    Alert.alert(
      'Cancel Plan',
      'Cancel your current plan? You can subscribe again anytime.',
      [
        { text: 'Keep Plan', style: 'cancel' },
        { text: 'Cancel Plan', style: 'destructive', onPress: doCancel },
      ]
    );
  };

  const isCurrentPlan = (plan) =>
    subscription?.planId === plan.id && subscription?.status === 'active';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Plans & Billing</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading plans…</Text>
        </View>
      ) : loadError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{loadError}</Text>
          <PrimaryButton
            label="Try Again"
            onPress={load}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.currentCard}>
            <Text style={styles.currentLabel}>Current plan</Text>
            <View style={styles.currentRow}>
              <Text style={styles.currentName}>
                {subscription ? subscription.planName : 'No active plan'}
              </Text>
              {subscription ? <StatusChip status={subscription.status} /> : null}
            </View>
            <Text style={styles.currentMeta}>
              {subscription
                ? subscription.status === 'active'
                  ? `${subscription.priceCents > 0 ? formatPrice(subscription.priceCents, subscription.currency) : 'Free'} · billed per ${formatInterval(subscription.billingInterval)}`
                  : 'This plan is not active right now.'
                : 'Choose a plan below to get started.'}
            </Text>

            {subscription ? (
              <PrimaryButton
                label="Cancel Plan"
                variant="outline"
                onPress={confirmCancel}
                loading={canceling}
                style={styles.cancelButton}
              />
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>
            {user?.role === 'recruiter' ? 'Recruiter plans' : 'Seeker plans'}
          </Text>

          {plans.map((plan) => {
            const current = isCurrentPlan(plan);
            const busy = busyPlanId === plan.id;

            return (
              <View
                key={plan.id}
                style={[styles.planCard, current && styles.planCardActive]}
              >
                <View style={styles.planHeader}>
                  <View style={styles.planInfo}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <Text style={styles.planPrice}>
                      {formatPrice(plan.priceCents, plan.currency)}
                      {plan.priceCents > 0 ? (
                        <Text style={styles.planInterval}>
                          {' '}
                          / {formatInterval(plan.billingInterval)}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                  {current ? (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  ) : null}
                </View>

                <PrimaryButton
                  label={
                    current
                      ? 'Current Plan'
                      : plan.priceCents === 0
                        ? 'Activate Free Plan'
                        : 'Continue to Payment'
                  }
                  onPress={() => choosePlan(plan)}
                  loading={busy}
                  disabled={current || Boolean(busyPlanId) || canceling}
                  variant={current ? 'outline' : 'primary'}
                  style={styles.planButton}
                />
              </View>
            );
          })}

          <Text style={styles.sectionTitle}>Payment history</Text>

          {payments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No payments yet. Paid receipts will appear here.
              </Text>
            </View>
          ) : (
            payments.map((payment) => (
              <View key={payment.id} style={styles.paymentCard}>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentPlan}>
                    {payment.planName || 'Plan'}
                  </Text>
                  <Text style={styles.paymentMeta}>
                    {formatDate(payment.createdAt)} · {payment.status}
                  </Text>
                </View>
                <Text style={styles.paymentAmount}>
                  {formatPrice(payment.amountCents, payment.currency)}
                </Text>
              </View>
            ))
          )}

          <Text style={styles.footnote}>
            Payments are processed securely through Stripe. You can cancel
            anytime.
          </Text>

          <View style={styles.bottomSpace} />
        </ScrollView>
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
    paddingBottom: 16,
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
  headerSpacer: {
    width: 38,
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  currentCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 18,
  },
  currentLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  currentName: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
  },
  currentMeta: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  cancelButton: {
    marginTop: 14,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    backgroundColor: 'transparent',
  },
  statusChip: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 24,
    marginBottom: 12,
  },
  planCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 10,
  },
  planCardActive: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  planPrice: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
  },
  planInterval: {
    color: colors.secondaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  currentBadge: {
    backgroundColor: '#DDEBE2',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  currentBadgeText: {
    color: '#2F6B4F',
    fontSize: 10,
    fontWeight: '800',
  },
  planButton: {
    marginTop: 14,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 8,
  },
  paymentInfo: {
    flex: 1,
    paddingRight: 10,
  },
  paymentPlan: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  paymentMeta: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 3,
    textTransform: 'capitalize',
  },
  paymentAmount: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  footnote: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 18,
    textAlign: 'center',
  },
  bottomSpace: {
    height: 24,
  },
});
