import unittest
from unittest.mock import patch, MagicMock
from main import main

class TestMain(unittest.TestCase):

    @patch('main.OpenAI')
    def test_main_success(self, mock_openai):
        # Mock the OpenAI client and its response
        mock_choice = MagicMock()
        mock_choice.message.content = "This is a test response."
        mock_response = MagicMock()
        mock_response.choices = [mock_choice]
        mock_openai.return_value.chat.completions.create.return_value = mock_response

        # Mock the command-line arguments
        with patch('sys.argv', ['main.py', 'test prompt']):
            # Call the main function
            main()

        # Assert that the OpenAI client was called with the correct parameters
        mock_openai.return_value.chat.completions.create.assert_called_once_with(
            model="deepseek-coder",
            messages=[
                {"role": "system", "content": "You are a helpful assistant"},
                {"role": "user", "content": "test prompt"},
            ],
            max_tokens=1024,
            temperature=0.7,
        )

    @patch('main.OpenAI')
    def test_main_no_response(self, mock_openai):
        # Mock the OpenAI client to return a response with no choices
        mock_response = MagicMock()
        mock_response.choices = []
        mock_openai.return_value.chat.completions.create.return_value = mock_response

        # Mock the command-line arguments
        with patch('sys.argv', ['main.py', 'test prompt']):
            # Call the main function
            main()

        # Assert that the error message is printed
        # You may need to capture stdout to assert the output

    @patch('main.OpenAI')
    def test_main_api_error(self, mock_openai):
        # Mock the OpenAI client to raise an exception
        mock_openai.return_value.chat.completions.create.side_effect = Exception("API Error")

        # Mock the command-line arguments
        with patch('sys.argv', ['main.py', 'test prompt']):
            # Call the main function
            main()

        # Assert that the error message is printed
        # You may need to capture stdout to assert the output

if __name__ == '__main__':
    unittest.main()
