# Project Gemini: Deepseek CLI Coder

This document tracks the history and development of the Deepseek CLI Coder, a proof-of-concept project for an internal AI hackathon. The goal was to create a CLI tool similar to `gemini-cli` and OpenAI's `codex`, using the Deepseek LLM model.

## Version 1: Python POC

The first version of the Deepseek CLI Coder was built with Python. The focus was on creating a solid foundation with good documentation and a user-friendly terminal interface.

### Key Features:

*   **Python-based:** The initial version was built with Python, using the `argparse` and `requests` libraries.
*   **OpenAI Compatibility:** The Deepseek API's compatibility with the OpenAI API format was leveraged, allowing the use of the `openai` library.
*   **User-Friendly Interface:** The `rich` library was used to create a more user-friendly terminal interface with spinners and formatted output.
*   **Error Handling:** The application included error handling for missing API keys, invalid requests, and API-returned errors.
*   **Unit Tests:** Unit tests were written using the `unittest` framework to ensure the application's stability.
*   **Containerization:** The application was containerized using Docker, with a `Dockerfile` and `docker-compose.yml` file.

## Version 2: Node.js Port

The second version of the Deepseek CLI Coder was a port of the Python POC to Node.js. The goal was to create a version of the tool that could be easily integrated into a Node.js-based workflow.

### Key Features:

*   **Node.js-based:** The application was ported to Node.js, using the `yargs`, `axios`, and `ora` libraries.
*   **Interactive Interface:** The Node.js version was updated to include an interactive terminal interface, using the `inquirer` and `chalk` libraries.
*   **Command-Based Interface:** The application was refactored to use a command-based interface, with commands for `help`, `auth`, `model`, and `system`.
*   **Conversation History:** The application was updated to include conversation history, allowing the user to have a more natural conversation with the LLM.
*   **Settings Persistence:** The application was updated to save and load settings from a `settings.json` file, allowing the user to persist their API key, model choice, and system message between sessions.
