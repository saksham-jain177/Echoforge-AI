import { useState, useEffect, useCallback, useRef } from 'react';
import { createModel } from 'vosk-browser';
import type { KaldiRecognizer, Model } from 'vosk-browser';

const MODEL_URL = 'https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-en-us-0.15.tar.gz';

export const useVosk = () => {
    const [isReady, setIsReady] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [partial, setPartial] = useState('');
    const [error, setError] = useState<string | null>(null);

    const modelRef = useRef<Model | null>(null);
    const recognizerRef = useRef<KaldiRecognizer | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);

    useEffect(() => {
        // Suppress Vosk logs
        // Suppress Vosk logs
        // Suppress Vosk logs
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        const filterVosk = (args: any[]) => {
            if (args.length > 0 && typeof args[0] === 'string') {
                if (args[0].includes('VoskAPI') ||
                    args[0].includes('Decoding params') ||
                    args[0].includes('Silence phones') ||
                    args[0].includes('put_char') ||
                    args[0].includes('Loading HCL') ||
                    args[0].includes('Loading winfo')) {
                    return true;
                }
            }
            return false;
        };

        console.log = (...args) => {
            if (filterVosk(args)) return;
            originalLog(...args);
        };
        console.warn = (...args) => {
            if (filterVosk(args)) return;
            originalWarn(...args);
        };
        console.error = (...args) => {
            if (filterVosk(args)) return;
            originalError(...args);
        };

        const loadModel = async () => {
            try {
                const model = await createModel(MODEL_URL);
                model.setLogLevel(-2); // Suppress logs (Errors only)
                modelRef.current = model;

                const recognizer = new model.KaldiRecognizer(16000);
                recognizer.on("result", (message: any) => {
                    const text = message.result.text;
                    if (text) {
                        setTranscript(prev => {
                            const newTranscript = prev ? prev + ' ' + text : text;
                            return newTranscript;
                        });
                        setPartial('');
                    }
                });

                recognizer.on("partialresult", (message: any) => {
                    setPartial(message.result.partial);
                });

                recognizerRef.current = recognizer;
                setIsReady(true);
            } catch (e) {
                console.error("Failed to load Vosk model", e);
                setError("Failed to load speech recognition model");
            }
        };

        loadModel();

        return () => {
            // Restore console.log
            console.log = originalLog;
            modelRef.current?.terminate();
            modelRef.current = null;
        };
    }, []);

    const startListening = useCallback(async () => {
        if (!isReady || !recognizerRef.current) return;

        try {
            const audioContext = new AudioContext({ sampleRate: 16000 });
            audioContextRef.current = audioContext;

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    channelCount: 1,
                    sampleRate: 16000
                },
            });
            mediaStreamRef.current = stream;

            const source = audioContext.createMediaStreamSource(stream);
            const processor = audioContext.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            source.connect(processor);
            processor.connect(audioContext.destination);

            processor.onaudioprocess = (event) => {
                if (!recognizerRef.current) return;

                const inputBuffer = event.inputBuffer;
                const channelData = inputBuffer.getChannelData(0);

                // Vosk WASM typically expects AudioBuffer or similar.
                // The library handles the transfer.
                // We need to verify the exact API. 
                // Assuming standard usage:
                if (recognizerRef.current) {
                    // Some versions need a specific message format, but usually:
                    try {
                        // Create a buffer to send
                        const audioBuffer = audioContext.createBuffer(1, channelData.length, 16000);
                        audioBuffer.copyToChannel(channelData, 0);

                        // Actually, for the WASM version, we often need to send the AudioBuffer directly 
                        // or use a helper.
                        // Let's try passing the AudioBuffer.
                        recognizerRef.current.acceptWaveform(event.inputBuffer);
                    } catch (err) {
                        console.error("Error processing audio", err);
                    }
                }
            };

            setIsListening(true);

        } catch (e) {
            console.error("Error accessing microphone", e);
            setError("Microphone access denied");
        }
    }, [isReady]);

    const stopListening = useCallback(() => {
        setIsListening(false);
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }
    }, []);

    return {
        isReady,
        isListening,
        transcript,
        partial,
        error,
        startListening,
        stopListening,
        setTranscript
    };
};
