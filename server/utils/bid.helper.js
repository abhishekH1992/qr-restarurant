import axios from "axios"

const openAiApiKey = () => process.env.CHATGPT_SECRET;

const openAiEndpoint = () =>
    process.env.CHATGPT_ENDPOINT ?? 'https://api.openai.com/v1/chat/completions';

const isResponsesApi = (endpoint) => endpoint.includes('/responses');

const buildPayload = (requestData, endpoint) => {
    if (!isResponsesApi(endpoint)) {
        return requestData;
    }

    const { messages, model, ...rest } = requestData;
    return {
        model,
        input: messages,
        ...rest,
    };
};

const extractContent = (data, endpoint) => {
    if (!isResponsesApi(endpoint)) {
        return data.choices[0].message.content;
    }

    if (data.output_text) {
        return data.output_text;
    }

    const messageItem = data.output?.find((item) => item.type === 'message');
    const textPart = messageItem?.content?.find((part) => part.type === 'output_text');
    if (textPart?.text) {
        return textPart.text;
    }

    throw new Error('Unexpected OpenAI Responses API payload shape');
};

export const chat = async (requestData) => {
    const apiKey = openAiApiKey();
    if (!apiKey) {
        throw new Error('Missing CHATGPT_SECRET in .env');
    }

    const endpoint = openAiEndpoint();
    const payload = buildPayload(requestData, endpoint);

    try {
        const response = await axios.post(endpoint, payload, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
        });
        return extractContent(response.data, endpoint);
    } catch (error) {
        if (error.response) {
            console.error('Error response data:', error.response.data);
            console.error('Error response status:', error.response.status);
            console.error('Error response headers:', error.response.headers);
        } else if (error.request) {
            console.error('Error request data:', error.request);
        } else {
            console.error('Error message:', error.message);
        }
        console.error('Error config:', error.config);
        throw error;
    }
};
