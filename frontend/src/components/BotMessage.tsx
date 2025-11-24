import ReactMarkdown from 'react-markdown';
import { useTypewriter } from './Typewriter';

interface BotMessageProps {
    text: string;
}

export const BotMessage = ({ text }: BotMessageProps) => {
    const typedText = useTypewriter(text, 10);

    return (
        <div className="markdown-content">
            <ReactMarkdown>{typedText}</ReactMarkdown>
        </div>
    );
};
