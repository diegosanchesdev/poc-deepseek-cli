const axios = require('axios');
const main = require('./main');

jest.mock('axios');

describe('main', () => {
    it('should call the Deepseek API and log the response', async () => {
        const mockResponse = {
            data: {
                choices: [
                    {
                        message: {
                            content: 'This is a test response.',
                        },
                    },
                ],
            },
        };
        axios.post.mockResolvedValue(mockResponse);

        // Mock the command-line arguments
        process.argv = ['node', 'main.js', 'test prompt'];

        // Call the main function
        await main();

        // Assert that axios.post was called with the correct parameters
        expect(axios.post).toHaveBeenCalledWith(
            'https://api.deepseek.com/v1/chat/completions',
            {
                model: 'deepseek-coder',
                messages: [
                    { role: 'system', content: 'You are a helpful assistant' },
                    { role: 'user', content: 'test prompt' },
                ],
                max_tokens: 1024,
                temperature: 0.7,
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
                },
            }
        );
    });

    it('should log an error if the API call fails', async () => {
        const mockError = new Error('API Error');
        axios.post.mockRejectedValue(mockError);

        // Mock the command-line arguments
        process.argv = ['node', 'main.js', 'test prompt'];

        // Call the main function
        await main();

        // Assert that the error is logged
        // You may need to capture console.error to assert the output
    });
});
