# 🎤 Voice Vibe Coder

A high-energy, low-latency, voice-based AI coding assistant for Antigravity/VS Code. Powered by the **Gemini 3.1 Flash Live API** via the official `@google/genai` SDK.

![Voice Vibe Coder Logo](https://img.shields.io/badge/Vibe-Coder-neon?style=for-the-badge&logo=google-gemini)

## ⚡ Features

- **🚀 Real-Time Voice Interaction**: Speak directly to your editor. Low-latency responses powered by Gemini's BidiGenerateContent.
- **🛠 Editor-Aware Tools**: VibeCoder can read your current context and apply code changes instantly.
  - `get_editor_context`: Reads the current file and cursor position.
  - `create_file`: Creates new files in your workspace.
  - `apply_code_change`: Modifies specific lines or entire files.
- **🔊 Native Audio Capture**: Bypasses browser/webview sandbox restrictions on Linux by using `arecord` for high-fidelity 16kHz PCM capture.
- **🎨 Modern Vibe UI**: A premium dark-mode interface with glassmorphic elements and neon accents.
- **📡 Live Telemetry**: Dedicated "Voice Vibe Coder Logs" output channel for real-time WebSocket and tool monitoring.

## 🏗 Architecture

Voice Vibe Coder uses a split-process architecture to solve the "Webview Sandbox" problem inherent in VS Code extensions:

1.  **Extension Host (Node.js)**:
    - Manages the **Gemini Live SDK** connection.
    - Spawns a native **`arecord`** child process to capture microphone input directly from the OS.
    - Streams raw 16kHz PCM bytes to Gemini.
    - Executes editor tools via the `vscode` API.
2.  **Webview (React)**:
    - Provides the user interface and visualizer.
    - Manages **24kHz PCM audio playback** using the Web Audio API.

## 🚀 Getting Started

### Prerequisites

- **OS**: Linux (tested on Ubuntu).
- **Native Tools**: `arecord` (from `alsa-utils`) must be installed.
  ```bash
  sudo apt-get install alsa-utils
  ```
- **API Key**: A Google Gemini API Key from [AI Studio](https://aistudio.google.com/).

### Installation (Quick Start for Testers)

If you just want to test the extension, download the latest `.vsix` from the [Releases](https://github.com/kengoon/voice-vibe-coder/releases) page.

1.  Open Antigravity or VS Code.
2.  Go to the **Extensions** view (`Ctrl+Shift+X`).
3.  Click the `...` menu in the top right of the Extensions panel.
4.  Select **Install from VSIX...** and choose the downloaded file.

### Installation (From Source)

1.  Clone the repository:
    ```bash
    git clone https://github.com/kengoon/voice-vibe-coder.git
    cd voice-vibe-coder
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Compile the extension:
    ```bash
    npm run compile
    ```

### Running the Extension

1.  Open the project in **Antigravity** or **VS Code**.
2.  Press **F5** to launch the `Extension Development Host`.
3.  In the new window, run the command **`Voice Vibe Coder: Start`** from the Command Palette.
4.  Enter your **Gemini API Key** when prompted (stored securely in SecretStorage).
5.  Click the **Mic** button and start coding with your voice!

## 🧪 Development

- **Build**: `npm run compile`
- **Watch**: `npm run watch`
- **Logs**: Check the `Output` panel and select `Voice Vibe Coder Logs`.

## 📄 License

MIT

---

*Built with high vibes and low latency.*
