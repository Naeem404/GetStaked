import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';
import { decode } from 'base64-arraybuffer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { coachLine, type Moment, type Persona } from '@/supabase/functions/voice-coach/lines';

// How each coach sounds when the phone's own voice has to stand in.
const PHONE_VOICE: Record<Persona, { rate: number; pitch: number }> = {
  drill_sergeant: { rate: 1, pitch: 0.75 },
  hype_beast: { rate: 1.12, pitch: 1.15 },
  gentle_guide: { rate: 0.88, pitch: 1 },
};

/** The coach's line for right now, and a way to hear it. */
export function useCoach(persona: Persona, moment: Moment, streak: number) {
  const line = coachLine(persona, moment, streak);
  const [speaking, setSpeaking] = useState(false);
  const player = useRef<AudioPlayer | null>(null);
  // Each line is made once, then played from the phone.
  const made = useRef<{ line: string; uri: string } | null>(null);
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current++;
    player.current?.remove();
    player.current = null;
    Speech.stop();
    setSpeaking(false);
  }, []);
  useEffect(() => stop, [stop, line]);

  async function toggle() {
    if (speaking) return stop();
    const mine = ++turn.current;
    setSpeaking(true);
    try {
      if (made.current?.line !== line) {
        const { data, error } = await supabase.functions.invoke('voice-coach', {
          body: { persona, moment, streak },
        });
        // An older version of the function says something else. Speak what's on screen instead.
        if (error || !data?.audio || data.message !== line) throw error ?? new Error('No voice');
        made.current = { line, uri: save(data.audio) };
      }
      if (mine !== turn.current) return;
      await setAudioModeAsync({ playsInSilentMode: true });
      const next = createAudioPlayer({ uri: made.current.uri });
      player.current = next;
      next.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) stop();
      });
      next.play();
    } catch {
      if (mine !== turn.current) return;
      const done = () => {
        if (mine === turn.current) setSpeaking(false);
      };
      Speech.speak(line, {
        language: 'en-US',
        ...PHONE_VOICE[persona],
        onDone: done,
        onStopped: done,
        onError: done,
      });
    }
  }

  return { line, speaking, toggle };
}

function save(audio: string): string {
  if (Platform.OS === 'web') return `data:audio/mpeg;base64,${audio}`;
  // A new name each time, or the player may replay the old line.
  const file = new File(Paths.cache, `coach-${Date.now()}.mp3`);
  file.write(new Uint8Array(decode(audio)));
  return file.uri;
}
