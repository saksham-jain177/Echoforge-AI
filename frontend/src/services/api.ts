const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export interface ChatResponse {
    response: string;
    cached?: boolean;
    error?: string;
}

export const fetchModels = async (): Promise<{ id: string; name: string; premium: boolean }[]> => {
    try {
        const response = await fetch(`${API_URL}/models`);
        if (!response.ok) throw new Error('Failed to fetch models');
        const data = await response.json();
        return data.models;
    } catch (error) {
        console.error('Error fetching models:', error);
        return [];
    }
};

export const sendMessage = async (message: string, model?: string, apiKey?: string): Promise<ChatResponse> => {
    try {
        const res = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message, model, api_key: apiKey }),
        });

        if (!res.ok) {
            throw new Error('Network response was not ok');
        }

        return await res.json();
    } catch (error) {
        console.error('Error sending message:', error);
        return { response: '', error: 'Failed to connect to server' };
    }
};
