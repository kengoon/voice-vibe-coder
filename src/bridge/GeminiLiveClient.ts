import * as vscode from 'vscode';
import { GoogleGenAI, Modality } from '@google/genai';
import { executeToolCall, toolDeclarations } from '../tools/editorTools';

const SYSTEM_INSTRUCTION = "You are VibeCoder, a high-energy, witty pair programmer. Use 'Affective Dialog' to match my mood. If I sound stressed by bugs, be calm and supportive; if I'm on a roll, be my hype-man.";
const MODEL = 'gemini-3.1-flash-live-preview';

export class GeminiLiveClient {
  private session: any = null;
  private apiKey: string;
  private webview: vscode.Webview;
  private onStatus: (status: string) => void;
  private outputChannel: vscode.OutputChannel;

  constructor(apiKey: string, webview: vscode.Webview, onStatus: (status: string) => void = () => { }, outputChannel: vscode.OutputChannel) {
    this.apiKey = apiKey;
    this.webview = webview;
    this.onStatus = onStatus;
    this.outputChannel = outputChannel;
  }

  public async connect() {
    this.outputChannel.appendLine(`[GeminiClient] Connecting using model: ${MODEL}`);
    this.onStatus('connecting');

    try {
      const ai = new GoogleGenAI({ apiKey: this.apiKey });

      const config = {
        responseModalities: [Modality.AUDIO],
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ functionDeclarations: toolDeclarations }],
      };

      this.session = await ai.live.connect({
        model: MODEL,
        config,
        callbacks: {
          onopen: () => {
            this.outputChannel.appendLine('[GeminiClient] Session opened. Waiting for setupComplete...');
          },
          onmessage: async (message: any) => {
            const raw = JSON.stringify(message);
            this.outputChannel.appendLine(`[GeminiClient] Message: ${raw.substring(0, 300)}`);
            if (message.setupComplete) {
              this.outputChannel.appendLine('[GeminiClient] Setup complete! Now listening.');
              this.onStatus('listening');
              this.sendInitialGreeting();
            }
            await this.handleResponse(message);
          },
          onerror: (e: any) => {
            this.outputChannel.appendLine(`[GeminiClient] Error: ${e.message}`);
            vscode.window.showErrorMessage(`Voice Vibe Coder Error: ${e.message}`);
            this.onStatus('disconnected');
          },
          onclose: (e: any) => {
            this.outputChannel.appendLine(`[GeminiClient] Session closed. Reason: ${e.reason}`);
            this.onStatus('disconnected');
          },
        },
      });

    } catch (err: any) {
      this.outputChannel.appendLine(`[GeminiClient] Failed to connect: ${err.message}`);
      vscode.window.showErrorMessage(`Voice Vibe Coder: Failed to connect - ${err.message}`);
      this.onStatus('disconnected');
    }
  }

  public disconnect() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
  }

  public sendAudioBuffer(pcmBuffer: Buffer) {
    if (!this.session) return;
    try {
      this.session.sendRealtimeInput({
        audio: {
          data: pcmBuffer.toString('base64'),
          mimeType: 'audio/pcm;rate=16000',
        }
      });
    } catch (e: any) {
      this.outputChannel.appendLine(`[GeminiClient] Error sending audio: ${e.message}`);
    }
  }

  private sendInitialGreeting() {
    if (!this.session) return;
    this.outputChannel.appendLine('[GeminiClient] Sending greeting...');
    try {
      this.session.sendRealtimeInput({
        text: 'Hello! Please introduce yourself out loud as my new Voice Vibe Coder pair programmer. Keep it highly energetic and brief!'
      });
    } catch (e: any) {
      this.outputChannel.appendLine(`[GeminiClient] Greeting error: ${e.message}`);
    }
  }

  private async handleResponse(response: any) {
    // Handle tool calls
    if (response.toolCall) {
      const functionResponses = [];
      for (const fc of response.toolCall.functionCalls) {
        this.outputChannel.appendLine(`[GeminiClient] Tool call received: ${fc.name} args: ${JSON.stringify(fc.args)}`);
        try {
          const result = await executeToolCall(fc.name, fc.args);
          this.outputChannel.appendLine(`[GeminiClient] Tool result: ${JSON.stringify(result)}`);
          functionResponses.push({ name: fc.name, id: fc.id, response: { result } });
        } catch (e: any) {
          this.outputChannel.appendLine(`[GeminiClient] Tool error: ${e.message}`);
          functionResponses.push({ name: fc.name, id: fc.id, response: { error: e.message } });
        }
      }
      this.session?.sendToolResponse({ functionResponses });
    }

    // Handle audio response
    const content = response.serverContent;
    if (content?.modelTurn?.parts) {
      for (const part of content.modelTurn.parts) {
        if (part.inlineData?.data) {
          this.outputChannel.appendLine('[GeminiClient] Received audio response chunk, forwarding to webview.');
          this.webview.postMessage({ type: 'audio', data: part.inlineData.data });
        }
      }
    }
  }
}
