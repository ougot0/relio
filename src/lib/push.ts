import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

if (Platform.OS !== 'web') Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
});

/**
 * Enregistre le jeton Expo Push de l'appareil. Nécessite un build EAS (identifiants APNs
 * gérés par EAS) et un projectId EAS dans app.json → extra.eas.projectId.
 */
export async function registerPush(userId: string) {
  // Web : pas de push (il faudrait des clés VAPID) ; les notifications arrivent en temps réel dans la page.
  if (Platform.OS === 'web') return;
  try {
    if (!Device.isDevice) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    if (!projectId) return;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await supabase.from('push_tokens').upsert({ user_id: userId, token, updated_at: new Date().toISOString() });
  } catch (e) {
    console.warn('Notifications push indisponibles', e);
  }
}
