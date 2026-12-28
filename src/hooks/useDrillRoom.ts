import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  fetchRoomSnapshot,
  isLocalPreviewSyncMode,
  sanitizeRoomCode,
} from '../services/drillService';
import { cloneBundle, subscribeLocalStore } from '../services/localFallbackStore';
import type { DrillEvent, DrillParticipant, DrillResponse, DrillRoom } from '../types/drill';

export interface UseDrillRoomState {
  room: DrillRoom | null;
  participants: DrillParticipant[];
  responses: DrillResponse[];
  events: DrillEvent[];
  loading: boolean;
  error: string | null;
  connected: boolean;
  syncMode: 'supabase' | 'local';
  refresh: () => Promise<void>;
}

export function useDrillRoom(rawRoomCode: string): UseDrillRoomState {
  const roomCode = sanitizeRoomCode(rawRoomCode);
  const [room, setRoom] = useState<DrillRoom | null>(null);
  const [participants, setParticipants] = useState<DrillParticipant[]>([]);
  const [responses, setResponses] = useState<DrillResponse[]>([]);
  const [events, setEvents] = useState<DrillEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [syncMode, setSyncMode] = useState<'supabase' | 'local'>('supabase');

  const refresh = useCallback(async () => {
    try {
      const snap = await fetchRoomSnapshot(roomCode);
      setRoom(snap.room);
      setParticipants(snap.participants);
      setResponses(snap.responses);
      setEvents(snap.events);
      setSyncMode(snap.mode);
      if (snap.mode === 'local') {
        setConnected(true);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '無法連線至即時同步伺服器');
    } finally {
      setLoading(false);
    }
  }, [roomCode]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    refresh();

    // Always subscribe to local fallback EventBus for instant Split-Screen sync in CSP preview
    const unsubLocal = subscribeLocalStore(() => {
      if (!active || !isLocalPreviewSyncMode()) return;
      const snap = cloneBundle(roomCode);
      setRoom(snap.room);
      setParticipants(snap.participants);
      setResponses(snap.responses);
      setEvents(snap.events);
      setSyncMode('local');
      setConnected(true);
    });

    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`kl-drill-${roomCode}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'kl_drill_rooms',
            filter: `room_code=eq.${roomCode}`,
          },
          (payload) => {
            if (!active || isLocalPreviewSyncMode()) return;
            if (payload.new && typeof payload.new === 'object' && 'room_code' in payload.new) {
              setRoom(payload.new as DrillRoom);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'kl_drill_participants',
            filter: `room_code=eq.${roomCode}`,
          },
          () => {
            if (!active || isLocalPreviewSyncMode()) return;
            supabase
              .from('kl_drill_participants')
              .select('*')
              .eq('room_code', roomCode)
              .order('joined_at', { ascending: true })
              .then(({ data }) => {
                if (active && data) setParticipants(data as DrillParticipant[]);
              });
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'kl_drill_responses',
            filter: `room_code=eq.${roomCode}`,
          },
          () => {
            if (!active || isLocalPreviewSyncMode()) return;
            supabase
              .from('kl_drill_responses')
              .select('*')
              .eq('room_code', roomCode)
              .order('submitted_at', { ascending: false })
              .limit(200)
              .then(({ data }) => {
                if (active && data) setResponses(data as DrillResponse[]);
              });
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'kl_drill_events',
            filter: `room_code=eq.${roomCode}`,
          },
          () => {
            if (!active || isLocalPreviewSyncMode()) return;
            supabase
              .from('kl_drill_events')
              .select('*')
              .eq('room_code', roomCode)
              .order('created_at', { ascending: false })
              .limit(250)
              .then(({ data }) => {
                if (active && data) setEvents(data as DrillEvent[]);
              });
          }
        )
        .subscribe((status) => {
          if (!active) return;
          if (status === 'SUBSCRIBED') {
            setConnected(true);
            setSyncMode('supabase');
          }
        });
    } catch {
      // ignore websocket creation error in strict sandbox
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isLocalPreviewSyncMode()) {
        refresh();
      }
    }, 12000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      unsubLocal();
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [roomCode, refresh]);

  return {
    room,
    participants,
    responses,
    events,
    loading,
    error,
    connected,
    syncMode,
    refresh,
  };
}
