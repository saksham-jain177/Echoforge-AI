import { useState, useEffect, useRef } from 'react';

export const useTypewriter = (text: string, speed = 10) => {
    const [displayedText, setDisplayedText] = useState('');
    const indexRef = useRef(0);

    useEffect(() => {
        if (!text) {
            setDisplayedText('');
            indexRef.current = 0;
            return;
        }

        if (indexRef.current >= text.length) {
            if (displayedText.length > text.length) {
                setDisplayedText(text);
                indexRef.current = text.length;
            }
            return;
        }

        const intervalId = setInterval(() => {
            if (indexRef.current < text.length) {
                indexRef.current++;
                setDisplayedText(text.slice(0, indexRef.current));
            } else {
                clearInterval(intervalId);
            }
        }, speed);

        return () => clearInterval(intervalId);
    }, [text, speed]);

    return displayedText;
};

interface TypewriterProps {
    text: string;
    speed?: number;
    cursor?: boolean;
}

export const Typewriter = ({ text, speed = 10, cursor = true }: TypewriterProps) => {
    const displayedText = useTypewriter(text, speed);

    return (
        <span>
            {displayedText}
            {cursor && <span className="blinking-cursor">|</span>}
        </span>
    );
};
