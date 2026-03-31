import { useRef, useCallback } from 'react';

/**
 * Hook to manage Audio output (24kHz PCM for Gemini response).
 * Queues audio chunks and plays them sequentially to avoid overlapping voices.
 */
export function useAudio() {
  const playCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);

  const initAudio = useCallback(() => {
    if (!playCtxRef.current) {
      playCtxRef.current = new window.AudioContext({ sampleRate: 24000 });
    }
    if (playCtxRef.current.state === 'suspended') {
      playCtxRef.current.resume();
    }
    nextPlayTimeRef.current = 0;
  }, []);

  /**
   * Gemini returns 24kHz 16-bit PCM audio as base64.
   * Chunks are scheduled sequentially using AudioContext.currentTime
   * so they don't overlap.
   */
  const playAudioChunk = useCallback(async (base64Audio: string) => {
    if (!playCtxRef.current) {
      playCtxRef.current = new window.AudioContext({ sampleRate: 24000 });
    }
    const ctx = playCtxRef.current;

    // Decode base64 to 16-bit PCM
    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const int16Buffer = new Int16Array(bytes.buffer);

    // Create AudioBuffer from PCM data
    const audioBuffer = ctx.createBuffer(1, int16Buffer.length, 24000);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < int16Buffer.length; i++) {
      channelData[i] = int16Buffer[i] / 32768.0;
    }

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    // Schedule to play after the previous chunk finishes
    const startTime = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    source.start(startTime);

    // Track when this chunk will finish
    nextPlayTimeRef.current = startTime + audioBuffer.duration;
  }, []);

  return {
    playAudioChunk,
    initAudio,
  };
}
