import * as vscode from 'vscode';
import * as path from 'path';
import { GeminiLiveClient } from './bridge/GeminiLiveClient';
import { AudioRecorder } from './bridge/AudioRecorder';

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel("Voice Vibe Coder Logs");
  context.subscriptions.push(outputChannel);
  outputChannel.appendLine("Voice Vibe Coder extension loaded.");

  let disposable = vscode.commands.registerCommand('voiceVibeCoder.start', async () => {
    outputChannel.show(true);
    outputChannel.appendLine("[System] Starting Voice Vibe Coder UI...");
    // 1. Check or ask for API Key via SecretStorage
    let apiKey = await context.secrets.get('gemini_api_key');
    if (!apiKey) {
      apiKey = await vscode.window.showInputBox({
        prompt: 'Enter your Gemini API Key for Live Audio Bridge',
        password: true,
      });
      if (apiKey) {
        await context.secrets.store('gemini_api_key', apiKey);
      } else {
        vscode.window.showErrorMessage('Gemini API Key is required to use Voice Vibe Coder.');
        return;
      }
    }

    // 2. Create Webview Panel
    const panel = vscode.window.createWebviewPanel(
      'voiceVibeCoder',
      'Voice Vibe Coder',
      vscode.ViewColumn.Two,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.file(path.join(context.extensionPath, 'dist'))],
      }
    );

    // 3. Set Webview HTML
    const scriptUri = panel.webview.asWebviewUri(
      vscode.Uri.file(path.join(context.extensionPath, 'dist', 'webview.js'))
    );

    panel.webview.html = getWebviewContent(scriptUri);

    let client: GeminiLiveClient | null = null;
    let recorder: AudioRecorder | null = null;

    panel.webview.onDidReceiveMessage((message) => {
      switch (message.type) {
        case 'connect':
          if (!client) {
            outputChannel.appendLine("[System] Received 'connect' event from UI. Launching background services.");
            client = new GeminiLiveClient(apiKey, panel.webview, (status) => {
              panel.webview.postMessage({ type: 'status', value: status });
            }, outputChannel);
            client.connect();

            recorder = new AudioRecorder();
            recorder.on('audio', (data: Buffer) => {
              if (client) {
                client.sendAudioBuffer(data);
              }
            });
            recorder.on('error', (err) => {
              outputChannel.appendLine(`[System - AudioRecorder Error] ${err.message}`);
              vscode.window.showErrorMessage(`Microphone Error: ${err.message}`);
              panel.webview.postMessage({ type: 'disconnect_forced' });
            });
            recorder.start(outputChannel);
          }
          break;
        case 'disconnect':
          if (client) {
            client.disconnect();
            client = null;
          }
          if (recorder) {
            recorder.stop();
            recorder = null;
          }
          break;
        case 'error':
          vscode.window.showErrorMessage(`Voice Vibe Coder Error: ${message.message}`);
          break;
      }
    });

    panel.onDidDispose(() => {
      if (client) {
        client.disconnect();
      }
    }, null, context.subscriptions);

    console.log('Voice Vibe Coder started.');
  });

  context.subscriptions.push(disposable);
}

function getWebviewContent(scriptUri: vscode.Uri): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Voice Vibe Coder</title>
    <style>
      body, html {
        margin: 0;
        padding: 0;
        height: 100%;
        background-color: var(--vscode-editor-background);
        color: var(--vscode-editor-foreground);
        font-family: var(--vscode-font-family);
      }
      #root {
        height: 100%;
        display: flex;
        flex-direction: column;
      }
    </style>
</head>
<body>
    <div id="root"></div>
    <script src="${scriptUri}"></script>
</body>
</html>`;
}

export function deactivate() {}
