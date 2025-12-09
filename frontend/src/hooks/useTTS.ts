import { useState, useCallback, useEffect, useRef } from 'react';

export const useTTS = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [supported, setSupported] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if ('speechSynthesis' in window) {
            setSupported(true);
        }
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            window.speechSynthesis.cancel();
        };
    }, []);

    const speak = useCallback(async (text: string, _config?: any, onEnd?: () => void) => {
        // Cancel any current speech
        window.speechSynthesis.cancel();
        // 1. Try ElevenLabs (Backend handles env vars)
        try {
            // We send empty keys if not in store, backend will use env vars
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
            const response = await fetch(`${apiUrl}/tts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                const audio = new Audio(url);
                audioRef.current = audio;

                audio.onended = () => {
                    setIsSpeaking(false);
                    URL.revokeObjectURL(url);
                    onEnd?.();
                };

                audio.onerror = () => {
                    console.error("Audio playback error");
                    setIsSpeaking(false);
                    onEnd?.();
                };

                await audio.play();
                return;
            } else if (response.status === 429) {
                console.info("Switching to offline voice (Cloud TTS busy/unavailable)");
            }
        } catch (e) {
            console.log("TTS fallback triggered (Standard behavior for high-traffic status)");
        }

        const utterance = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();

        // Try to find a male voice
        const preferredVoice = voices.find(v => v.name.includes('Google US English Male')) ||
            voices.find(v => v.name.includes('Microsoft Mark')) ||
            voices.find(v => v.name.includes('David')) ||
            voices.find(v => v.name.toLowerCase().includes('male') && v.lang.startsWith('en')) ||
            voices.find(v => v.lang.startsWith('en'));

        if (preferredVoice) {
            utterance.voice = preferredVoice;
        }

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => {
            setIsSpeaking(false);
            onEnd?.();
        };
        utterance.onerror = () => {
            setIsSpeaking(false);
            onEnd?.();
        };

        window.speechSynthesis.speak(utterance);
    }, [supported]);

    const cancel = useCallback(() => {
        window.speechSynthesis.cancel();
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
        setIsSpeaking(false);
    }, []);

    return {
        isSpeaking,
        speak,
        cancel,
        supported
    };
};
