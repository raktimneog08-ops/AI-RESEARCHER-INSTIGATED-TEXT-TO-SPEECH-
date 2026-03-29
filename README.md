# Nexus Research Platform

Nexus Research is an intelligent, chat-based AI research chatbot designed for researchers, developers, students, and scientists. It leverages the cutting-edge **Google Gemini API** for generating structured, error-free research outputs, while integrating **ElevenLabs** for dynamic, high-definition text-to-speech functionality.

## 🚀 Features

- **Advanced Chat Interface**: A modern, sleek UI with a smooth conversational flow, featuring structured output parsing using Markdown.
- **Dynamic Theming**: Fully customizable user experience with four beautifully crafted local themes: 
  - Dark (Default)
  - Light
  - Deep Blue
  - Purple Haze
- **High-Fidelity Text-To-Speech (TTS)**: Seamless audio playback powered by ElevenLabs. Integrates a fallback native browser voice synthesis engine if no API key is provided.
- **Save & Bookmark**: Bookmarked reports are securely saved locally in your browser.
- **Interactive Bookmark Modal**: View all your saved sessions in a clean modal. Features floating scrollbars, expandable reading views, direct report downloads, and quick trash operations.
- **Local Markdown Export**: Quickly download any generated AI response into a structured `.md` file to your computer.
- **Secure Configuration**: Setup your API keys locally directly in your interactive sidebar. Keys are stored strictly on-device in your browser session for maximum privacy.

## 🛠️ Technology Stack

- **HTML5 & CSS3**: Custom vanilla layouts prioritizing performance, glassmorphism UI elements, smooth scrolling, and responsive flexbox design.
- **JavaScript (Vanilla)**: For dynamic application logic, interactions, layout swapping, and local storage state management without the overhead of heavy frameworks.
- **Google Gemini API**: Utilizing the `gemini-2.5-flash` model for generating deep, factual research.
- **ElevenLabs API**: For ultra-realistic text-to-speech rendering inline with chat messages.
- **FontAwesome**: Scalable vector icons for clean and modern graphical elements.
- **Marked.js**: Instant markdown rendering directly inside chat dialogues.

## 📋 Installation & Usage

Because Nexus Research is built with vanilla web technologies, setup is incredibly straightforward—no compilation or package installation is required!

1. **Clone or Download the Repository**:
   Download the project files (`index.html`, `style.css`, and `script.js`) into a single directory.

2. **Open the App**:
   Simply open `index.html` in any modern web browser to launch the app instantly.

3. **Configure API Keys**:
   - Open the left-hand sidebar using the hamburger menu.
   - Enter your **Gemini API Key**. This is required for the text completion to function.
   - Enter your **ElevenLabs API Key** (Optional). If left blank, the app relies on your system's native voice functionality for reading out texts.
   - Click **Save Keys**.

4. **Start Researching**:
   Type a topic into the input terminal and hit send!

## 💾 State Management
Nexus utilizes your browser's `localStorage` to preserve your:
- Active UI Theme
- Locally saved API Keys
- Timestamped Bookmarks & Saved Reports

## 📝 License

This project is open-sourced and available for personal configuration and educational use.
