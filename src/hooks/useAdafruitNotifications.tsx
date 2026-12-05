import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AIO_USERNAME = 'systemprototype1017';
const AIO_KEY = process.env.EXPO_PUBLIC_AIO_KEY || '';

const TEMP_MIN = 30; // °C
const TEMP_MAX = 37; // °C
const HUM_MIN = 40; // %
const HUM_MAX = 70; // %
const AMMONIA_MOD_PPM = 10; // Moderate
const AMMONIA_POOR_PPM = 18; // Poor / Hazardous

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'Unread' | 'Read';
  important: boolean;
}

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  refreshing: boolean;
  errorMsg: string | null;
  refresh: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

function formatFeedTime(createdAt?: string): string {
  if (!createdAt) return 'Latest';
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return 'Latest';
  return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function NotificationProvider({
  children,
  pollIntervalMs = 10000,
}: {
  children: React.ReactNode;
  pollIntervalMs?: number;
}) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchAdafruitNotifications = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    const headers: HeadersInit = AIO_KEY ? { 'X-AIO-Key': AIO_KEY } : {};

    try {
      const [tempRes, humRes, ammoniaRes] = await Promise.all([
        fetch(`https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/temp/data/last`, {
          headers,
        }),
        fetch(`https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/hum/data/last`, {
          headers,
        }),
        fetch(
          `https://io.adafruit.com/api/v2/${AIO_USERNAME}/feeds/ammonia/data/last`,
          { headers }
        ),
      ]);

      const [tempData, humData, ammoniaData] = await Promise.all([
        tempRes.json(),
        humRes.json(),
        ammoniaRes.json(),
      ]);

      const nextItems: NotificationItem[] = [];

      // Temperature feed (temp)
      if (tempData?.value !== undefined && tempData?.value !== null && tempData.value !== '') {
        const tempNum = parseFloat(tempData.value);
        const timeLabel = formatFeedTime(tempData.created_at);

        if (!Number.isNaN(tempNum)) {
          if (tempNum > TEMP_MAX) {
            nextItems.push({
              id: `temp-high-${tempNum.toFixed(1)}`,
              title: `High Temperature (${tempNum.toFixed(1)}°C)`,
              subtitle: `Brooder 1 · Above ${TEMP_MAX}°C · ${timeLabel}`,
              type: 'Unread',
              important: true,
            });
          } else if (tempNum < TEMP_MIN) {
            nextItems.push({
              id: `temp-low-${tempNum.toFixed(1)}`,
              title: `Low Temperature (${tempNum.toFixed(1)}°C)`,
              subtitle: `Brooder 1 · Below ${TEMP_MIN}°C · ${timeLabel}`,
              type: 'Unread',
              important: true,
            });
          } else {
            nextItems.push({
              id: `temp-ok-${tempNum.toFixed(1)}`,
              title: `Temperature Normal (${tempNum.toFixed(1)}°C)`,
              subtitle: `Brooder 1 · Target ${TEMP_MIN}–${TEMP_MAX}°C · ${timeLabel}`,
              type: 'Read',
              important: false,
            });
          }
        }
      }

      // Humidity feed (hum)
      if (humData?.value !== undefined && humData?.value !== null && humData.value !== '') {
        const humNum = parseFloat(humData.value);
        const timeLabel = formatFeedTime(humData.created_at);

        if (!Number.isNaN(humNum)) {
          if (humNum > HUM_MAX) {
            nextItems.push({
              id: `hum-high-${humNum.toFixed(1)}`,
              title: `High Humidity (${humNum.toFixed(1)}%)`,
              subtitle: `Brooder 1 · Above ${HUM_MAX}% · ${timeLabel}`,
              type: 'Unread',
              important: true,
            });
          } else if (humNum < HUM_MIN) {
            nextItems.push({
              id: `hum-low-${humNum.toFixed(1)}`,
              title: `Low Humidity (${humNum.toFixed(1)}%)`,
              subtitle: `Brooder 1 · Below ${HUM_MIN}% · ${timeLabel}`,
              type: 'Unread',
              important: false,
            });
          } else {
            nextItems.push({
              id: `hum-ok-${humNum.toFixed(1)}`,
              title: `Humidity Normal (${humNum.toFixed(1)}%)`,
              subtitle: `Brooder 1 · Target ${HUM_MIN}–${HUM_MAX}% · ${timeLabel}`,
              type: 'Read',
              important: false,
            });
          }
        }
      }

      // Ammonia / Gas feed (ammonia)
      if (
        ammoniaData?.value !== undefined &&
        ammoniaData?.value !== null &&
        ammoniaData.value !== ''
      ) {
        const ppmNum = parseFloat(ammoniaData.value);
        const timeLabel = formatFeedTime(ammoniaData.created_at);

        if (!Number.isNaN(ppmNum)) {
          if (ppmNum > AMMONIA_POOR_PPM) {
            nextItems.push({
              id: `ammonia-poor-${ppmNum.toFixed(1)}`,
              title: `Poor / Hazardous Air (${ppmNum.toFixed(1)} ppm)`,
              subtitle: `Brooder 1 · Ammonia > ${AMMONIA_POOR_PPM} ppm · ${timeLabel}`,
              type: 'Unread',
              important: true,
            });
          } else if (ppmNum > AMMONIA_MOD_PPM) {
            nextItems.push({
              id: `ammonia-mod-${ppmNum.toFixed(1)}`,
              title: `Moderate Ammonia (${ppmNum.toFixed(1)} ppm)`,
              subtitle: `Brooder 1 · Ammonia > ${AMMONIA_MOD_PPM} ppm · ${timeLabel}`,
              type: 'Unread',
              important: true,
            });
          } else {
            nextItems.push({
              id: `ammonia-good-${ppmNum.toFixed(1)}`,
              title: `Air Quality Good (${ppmNum.toFixed(1)} ppm)`,
              subtitle: `Brooder 1 · Normal Ammonia · ${timeLabel}`,
              type: 'Read',
              important: false,
            });
          }
        }
      }

      setNotifications((prev) => {
        const readIds = new Set(
          prev.filter((item) => item.type === 'Read').map((item) => item.id)
        );
        return nextItems.map((item) =>
          readIds.has(item.id) ? { ...item, type: 'Read' } : item
        );
      });
      setErrorMsg(null);
    } catch (error) {
      console.error('Error fetching Adafruit IO notifications:', error);
      setErrorMsg('Unable to sync latest sensor feeds from Adafruit IO.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAdafruitNotifications(false);
    const interval = setInterval(() => {
      fetchAdafruitNotifications(false);
    }, pollIntervalMs);
    return () => clearInterval(interval);
  }, [fetchAdafruitNotifications, pollIntervalMs]);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, type: 'Read' } : item))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, type: 'Read' })));
  }, []);

  const unreadCount = notifications.filter((item) => item.type === 'Unread').length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        refreshing,
        errorMsg,
        refresh: () => fetchAdafruitNotifications(true),
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useAdafruitNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useAdafruitNotifications must be used inside <NotificationProvider>');
  }
  return ctx;
}