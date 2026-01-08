import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform, DeviceEventEmitter, Alert } from 'react-native';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import { API_ENDPOINTS } from '../config/api';
import * as NavigationService from './NavigationService';

/**
 * Request permission for notifications
 */
export const requestUserPermission = async () => {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('Notification permission granted.');
        return true;
      } else {
        console.log('Notification permission denied.');
        return false;
      }
    } catch (err) {
      console.warn(err);
      return false;
    }
  } else {
    // For iOS and older Android
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      console.log('Authorization status:', authStatus);
      return true;
    }
    return false;
  }
};

/**
 * Get FCM Token and send to backend
 */
export const syncFCMToken = async (userId: number, authToken: string) => {
  try {
    const hasPermission = await requestUserPermission();
    
    if (!hasPermission) { 
        console.log('Permission not granted, skipping token sync');
        return; 
    }

    // Get the token
    const fcmToken = await messaging().getToken();
    if (fcmToken) {
      console.log('Your Firebase Token is:', fcmToken);
      await sendTokenToBackend(fcmToken, userId, authToken);
    } else {
      console.log('Failed to get FCM token');
    }

    // Listen for token refreshes
    messaging().onTokenRefresh(async (token) => {
        console.log('Token refreshed:', token);
        await sendTokenToBackend(token, userId, authToken);
    });

  } catch (error) {
    console.error('Error getting FCM token:', error);
  }
};

/**
 * Send token to backend
 */
const sendTokenToBackend = async (fcmToken: string, userId: number, authToken: string) => {
    try {
        const response = await fetch(API_ENDPOINTS.FCM_TOKEN, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`,
            },
            body: JSON.stringify({
                fcm_token: fcmToken,
                id_pelanggan: userId
            }),
        });

        const text = await response.text();
        try {
            const data = JSON.parse(text);
            if (response.ok) {
                console.log('FCM Token Backend Response:', data);
            } else {
                console.warn('Backend returned error for FCM sync:', data);
            }
        } catch {
             console.warn('Failed to parse FCM response as JSON:', text.substring(0, 100));
        }

    } catch (error) {
        console.error('Failed to connect to FCM backend:', error);
    }
};

/**
 * Handle notification data and navigate
 */
const handleNotificationData = (remoteMessage: any) => {
  const data = remoteMessage.data || remoteMessage.notification?.data;
  const noNota = data?.no_nota;
  const type = data?.type;
  
  if (noNota) {
    console.log(`Handling ${type || 'general'} notification for: ${noNota}`);
    
    // If it's a delivery check, we might want to show a specific alert or just navigate
    if (type === 'DELIVERY_CHECK') {
      Alert.alert(
        'Konfirmasi Penerimaan 📦',
        `Apakah pesanan #${noNota} sudah Anda terima? Mohon konfirmasi di halaman detail.`,
        [
          { text: 'Nanti', style: 'cancel' },
          { text: 'Lihat Detail', onPress: () => NavigationService.navigate('OrderDetail', { no_nota: noNota }) }
        ]
      );
    } else {
      NavigationService.navigate('OrderDetail', { no_nota: noNota });
    }
  }
};

/**
 * Background Message Handler
 */
export const backgroundMessageHandler = async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
    console.log('Message handled in the background!', remoteMessage);
    // Notifee can also be used here if needed to display custom notifications from data-only messages
};

/**
 * Initialize Notification Listeners
 */
export const notificationListener = () => {
  // 1. Listen for background/quit state (when user clicks notification)
  messaging().onNotificationOpenedApp(remoteMessage => {
    console.log('Notification caused app to open from background state:', remoteMessage);
    handleNotificationData(remoteMessage);
  });

  // 2. Check for initial notification (when app is opened from closed state)
  messaging()
    .getInitialNotification()
    .then(remoteMessage => {
      if (remoteMessage) {
        console.log('Notification caused app to open from quit state:', remoteMessage);
        handleNotificationData(remoteMessage);
      }
    });

  // 3. Foreground handler with Notifee
  const unsubscribeOnMessage = messaging().onMessage(async remoteMessage => {
    console.log('Foreground FCM message arrived:', JSON.stringify(remoteMessage));
    
    // Emit event for screens to refresh data if needed
    DeviceEventEmitter.emit('notificationReceived', remoteMessage);
    
    try {
      // Create a channel (required for Android)
      const channelId = await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        importance: AndroidImportance.HIGH,
      });

      // Display a local notification
      await notifee.displayNotification({
        title: remoteMessage.notification?.title || 'Notifikasi Baru',
        body: remoteMessage.notification?.body || 'Anda memiliki pembaruan pesanan.',
        data: remoteMessage.data, 
        android: {
          channelId,
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
        },
      });

      // Special handling based on type for foreground UX
      const type = remoteMessage.data?.type;
      const noNota = remoteMessage.data?.no_nota;

      if (type === 'DELIVERY_CHECK' && noNota) {
        Alert.alert(
          'Paket Sudah Sampai? 📦',
          `Pesanan #${noNota} seharusnya sudah sampai. Apakah Anda sudah menerimanya?`,
          [
            { text: 'Belum', style: 'cancel' },
            { text: 'Sudah, Lihat Detail', onPress: () => handleNotificationData(remoteMessage) }
          ]
        );
      }
    } catch (error) {
      console.error('Failed to display notifee notification:', error);
      
      // Fallback Alert if Notifee fails (usually happens if native module is not ready/built)
      const noNota = remoteMessage.data?.no_nota;
      Alert.alert(
        remoteMessage.notification?.title || 'Notifikasi Baru',
        remoteMessage.notification?.body || 'Anda memiliki pembaruan pesanan.',
        noNota ? [
          { text: 'Nanti', style: 'cancel' },
          { text: 'Lihat Detail', onPress: () => handleNotificationData(remoteMessage) }
        ] : [{ text: 'OK' }]
      );
    }
  });

  // 4. Listen for foreground notification clicks (via Notifee)
  const unsubscribeForegroundEvent = notifee.onForegroundEvent(({ type, detail }) => {
    try {
      if (type === EventType.PRESS && detail.notification) {
          console.log('User pressed the foreground notification');
          handleNotificationData(detail.notification);
      }
    } catch (error) {
      console.error('Error handling foreground notification press:', error);
    }
  });

  return () => {
    unsubscribeOnMessage();
    unsubscribeForegroundEvent();
  };
};

/**
 * Trigger a local payment reminder
 */
export const showPaymentReminder = async (noNota: string, remainingAmount: number) => {
    const channelId = await notifee.createChannel({
        id: 'payment_reminder',
        name: 'Payment Reminder',
        importance: AndroidImportance.HIGH,
    });

    await notifee.displayNotification({
        title: 'Tagihan Belum Lunas 💳',
        body: `Pesanan #${noNota} memiliki sisa tagihan Rp ${remainingAmount.toLocaleString('id-ID')}. Segera lunasi pembayaran Anda.`,
        data: { no_nota: noNota },
        android: {
            channelId,
            importance: AndroidImportance.HIGH,
            pressAction: {
                id: 'default',
            },
        },
    });
};

/**
 * Trigger a notification when order status becomes 'Telah Sampai Tujuan'
 */
export const showOrderArrivedNotification = async (noNota: string) => {
    const channelId = await notifee.createChannel({
        id: 'order_arrived',
        name: 'Order Arrived',
        importance: AndroidImportance.HIGH,
    });

    await notifee.displayNotification({
        title: 'Paket Telah Sampai! 📦',
        body: `Pesanan #${noNota} telah sampai di tujuan. Silakan cek dan konfirmasi pesanan selesai.`,
        data: { no_nota: noNota, type: 'ORDER_ARRIVED' },
        android: {
            channelId,
            importance: AndroidImportance.HIGH,
            pressAction: {
                id: 'default',
            },
        },
    });
};
