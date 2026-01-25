const inquirer = require('inquirer');
const axios = require('axios');
const ora = require('ora');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const arts = require('./arts');
const agents = require('./agents');
const boxen = require('boxen');

inquirer.registerPrompt('autocomplete', require('inquirer-autocomplete-prompt'));

const SETTINGS_PATH = path.join(__dirname, 'settings.json');
const CONVERSATION_PATH = path.join(__dirname, 'data-conversation');
const COMMANDS = ['/help', '/auth', '/model', '/system', '/agents', '/agent', '/code-art', '/exit'];

let apiKey;
let model = 'deepseek-coder';
let systemMessage = 'You are a helpful assistant';
let agentName = 'default';
const conversationHistory = [];
let sessionLogFile;
let currentSessionId;

const saveSettings = () => {
    const settings = { apiKey, model, systemMessage, agentName };
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
};

const loadSettings = () => {
    if (fs.existsSync(SETTINGS_PATH)) {
        const settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
        apiKey = settings.apiKey;
        model = settings.model || model;
        systemMessage = settings.systemMessage || systemMessage;
        agentName = settings.agentName || 'default';
        // console.log(chalk.blue('Settings loaded from settings.json')); // Suppress log to keep header clean
    }
};

const displayHeader = () => {
    console.clear();
    const headerContent = `
${chalk.bold.cyan('Deepseek CLI Coder')}
${chalk.dim('----------------------------------------')}
${chalk.bold('Session ID:')} ${currentSessionId}
${chalk.bold('Model:')}      ${model}
${chalk.bold('Agent:')}      ${agentName}
${chalk.bold('Date:')}       ${new Date().toLocaleString()}
${chalk.dim('----------------------------------------')}
${chalk.yellow('Type "/" for commands or just chat.')}
    `.trim();

    console.log(boxen(headerContent, {
        padding: 1,
        margin: 1,
        borderStyle: 'round',
        borderColor: 'cyan',
        title: 'PROJECT GEMINI',
        titleAlignment: 'center'
    }));
};

const logConversation = (role, content, usage) => {
    const timestamp = new Date().toISOString();
    let logEntry = `\n---\n\n**[${role.toUpperCase()}]** - ${timestamp}\n\n`;
    logEntry += content;
    if (usage) {
        logEntry += `\n\n*Tokens Used: ${usage.total_tokens} (Prompt: ${usage.prompt_tokens}, Completion: ${usage.completion_tokens})*`;
    }
    fs.appendFileSync(sessionLogFile, logEntry);
};

const callApi = async (prompt) => {
    // Spinner is less useful for streaming, but we can show a starting indicator
    const spinner = ora('Connecting to Deepseek API...').start();
    
    try {
        const response = await axios.post(
            'https://api.deepseek.com/v1/chat/completions',
            {
                model: model,
                messages: [
                    { role: 'system', content: systemMessage },
                    ...conversationHistory,
                    { role: 'user', content: prompt },
                ],
                max_tokens: 8192,
                temperature: 0.7,
                stream: true,
                stream_options: { include_usage: true }
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`,
                },
                responseType: 'stream'
            }
        );

        spinner.stop(); // Stop spinner before streaming starts
        console.log(chalk.green('Deepseek Response:'));

        let fullResponse = '';
        let usageData = null;
        
        response.data.on('data', (chunk) => {
            const lines = chunk.toString().split('\n');
            for (const line of lines) {
                if (line.trim() === '') continue;
                if (line.trim() === 'data: [DONE]') continue;
                if (line.startsWith('data: ')) {
                    try {
                        const jsonStr = line.replace('data: ', '');
                        const json = JSON.parse(jsonStr);
                        
                        if (json.choices && json.choices.length > 0) {
                            const content = json.choices[0].delta.content || '';
                            process.stdout.write(chalk.cyan(content));
                            fullResponse += content;
                        }
                        
                        if (json.usage) {
                            usageData = json.usage;
                        }
                    } catch (e) {
                        // Ignore parse errors for partial chunks
                    }
                }
            }
        });

        await new Promise((resolve, reject) => {
            response.data.on('end', () => {
                process.stdout.write('\n'); // Newline after stream
                conversationHistory.push({ role: 'user', content: prompt });
                conversationHistory.push({ role: 'assistant', content: fullResponse });
                logConversation('user', prompt);
                logConversation('assistant', fullResponse, usageData); 
                resolve();
            });
            
            response.data.on('error', (err) => {
                reject(err);
            });
        });

    } catch (error) {
        spinner.fail(chalk.red('Error'));
        const errorMessage = error.response ? JSON.stringify(error.response.data, null, 2) : error.message;
        console.error(chalk.red(errorMessage));
        logConversation('error', errorMessage);
    }
};

const handleCommand = async (command) => {
    const [cmd, ...args] = command.slice(1).split(' ');
    switch (cmd.toLowerCase()) {
        case 'help':
            console.log(chalk.bold.yellow('Available Commands:'));
            console.log(chalk.cyan('/help') + ' - Display this help message.');
            console.log(chalk.cyan('/auth') + ' - Re-enter your API key.');
            console.log(chalk.cyan('/model <model-name>') + ' - Switch the LLM model (e.g., /model deepseek-chat).');
            console.log(chalk.cyan('/system <message>') + ' - Set a new system message (e.g., /system You are a pirate).');
            console.log(chalk.cyan('/agents') + ' - List available agents.');
            console.log(chalk.cyan('/agent <agent-name>') + ' - Select an agent to set its system message.');
            console.log(chalk.cyan('/code-art') + ' - Display a random ASCII art.');
            console.log(chalk.cyan('/exit') + ' - Exit the application.');
            break;
        case 'code-art':
            const randomArt = arts[Math.floor(Math.random() * arts.length)];
            console.log(chalk.magenta(randomArt));
            break;
        case 'auth':
            const { key } = await inquirer.prompt([
                {
                    type: 'password',
                    name: 'key',
                    message: 'Please enter your new Deepseek API Key:',
                    mask: '*',
                },
            ]);
            apiKey = key;
            saveSettings();
            console.log(chalk.green('API Key updated and saved.'));
            break;
        case 'model':
            const newModel = args[0];
            if (newModel) {
                model = newModel;
                saveSettings();
                console.log(chalk.green(`Model switched to: ${model} and saved.`));
                // Update header to reflect new model
                displayHeader(); 
                // Note: Clearing screen hides history. 
                // Maybe just log update? 
                // For now, let's re-render header only if user changes model, 
                // but that wipes chat history from screen. 
                // Better: Just log the change.
                console.log(chalk.yellow('Note: Screen cleared to update settings. History is saved in log file.'));
            } else {
                console.log(chalk.red('Please specify a model. Available models: deepseek-coder, deepseek-chat'));
            }
            break;
        case 'system':
            const newSystemMessage = args.join(' ');
            if (newSystemMessage) {
                systemMessage = newSystemMessage;
                agentName = 'custom';
                saveSettings();
                console.log(chalk.green(`System message updated and saved.`));
            } else {
                console.log(chalk.red('Please specify a system message.'));
            }
            break;
        case 'agents':
            console.log(chalk.bold.yellow('Available Agents:'));
            Object.keys(agents).forEach(name => {
                console.log(`- ${chalk.cyan(name)}: ${agents[name].description}`);
            });
            break;
        case 'agent':
            const selectedAgentName = args[0];
            if (selectedAgentName && agents[selectedAgentName]) {
                agentName = selectedAgentName;
                systemMessage = agents[selectedAgentName].systemMessage;
                saveSettings();
                console.log(chalk.green(`Agent set to "${agentName}". System message updated.`));
                displayHeader();
                console.log(chalk.yellow('Note: Screen cleared to update settings. History is saved in log file.'));
            } else if (selectedAgentName) {
                console.log(chalk.red(`Agent "${selectedAgentName}" not found. Type /agents to see the list.`));
            } else {
                console.log(chalk.red('Please specify an agent name. Type /agents to see the list.'));
            }
            break;
        default:
            console.log(chalk.red('Unknown command. Type /help for a list of commands.'));
            break;
    }
};

const main = async () => {
    // console.log(chalk.bold.yellow('--- Deepseek CLI Coder ---')); // Replaced by Header
    if (!fs.existsSync(CONVERSATION_PATH)) {
        fs.mkdirSync(CONVERSATION_PATH);
    }
    currentSessionId = uuidv4();
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    sessionLogFile = path.join(CONVERSATION_PATH, `${timestamp}-${currentSessionId}.md`);
    fs.writeFileSync(sessionLogFile, `# Deepseek CLI Coder Session Log\n\n**Session ID:** ${currentSessionId}\n**Timestamp:** ${timestamp}\n`);

    loadSettings();
    displayHeader();

    if (!apiKey) {
        console.log(chalk.yellow('API Key not found.'));
        const { key } = await inquirer.prompt([
            {
                type: 'password',
                name: 'key',
                message: 'Please enter your Deepseek API Key:',
                mask: '*',
            },
        ]);
        apiKey = key;
        saveSettings();
        console.log(chalk.green('API Key saved.'));
        displayHeader(); // Redraw header after auth
    }

    let continuePrompting = true;
    while (continuePrompting) {
        const { prompt } = await inquirer.prompt([
            {
                type: 'autocomplete',
                name: 'prompt',
                message: chalk.bgBlue.white.bold(' INPUT ') + ' ',
                searchText: 'Searching commands...',
                emptyText: 'No matching commands',
                suggestOnly: true,
                source: (answers, input) => {
                    input = input || '';
                    if (input.startsWith('/')) {
                        return new Promise((resolve) => {
                            const fuzzyResult = COMMANDS.filter(cmd => 
                                cmd.toLowerCase().includes(input.toLowerCase())
                            );
                            resolve(fuzzyResult);
                        });
                    }
                    return Promise.resolve([]);
                }
            },
        ]);

        if (prompt.startsWith('/')) {
            if (prompt.toLowerCase() === '/exit') {
                continuePrompting = false;
            } else {
                await handleCommand(prompt);
            }
        } else {
            // Optional: Print a divider or user bubble to make it look nice in the log
            // console.log(chalk.blue('You: ') + prompt); // Already handled by inquirer showing the answer?
            // Inquirer usually prints the answer line. We can rely on that or add styling.
            await callApi(prompt);
        }
    }
    console.log(chalk.bold.yellow('Exiting Deepseek CLI Coder. Goodbye!'));
};
if (require.main === module) {
    main();
}

module.exports = main;
