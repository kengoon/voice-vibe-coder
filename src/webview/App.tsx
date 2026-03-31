import React, { useState, useEffect } from 'react';
import { useAudio } from './hooks/useAudio';
import VibeVisualizer from './components/VibeVisualizer';
import { Mic, MicOff, Activity } from 'lucide-react';

const vscode = acquireVsCodeApi();

export default function App() {
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'listening'>('disconnected');
  const { playAudioChunk, initAudio } = useAudio();

  useEffect(() => {
    const messageHandler = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'audio') {
        playAudioChunk(message.data);
      } else if (message.type === 'disconnect_forced') {
        setStatus('disconnected');
      } else if (message.type === 'status') {
        setStatus(message.value);
      }
    };
    window.addEventListener('message', messageHandler);
    return () => window.removeEventListener('message', messageHandler);
  }, [playAudioChunk]);

  const toggleConnection = () => {
    if (status !== 'disconnected') {
      setStatus('disconnected');
      vscode.postMessage({ type: 'disconnect' });
    } else {
      initAudio();
      setStatus('connecting');
      vscode.postMessage({ type: 'connect' });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 min-h-screen bg-vscode-bg text-vscode-fg">
      <header className="mb-8 flex flex-col items-center gap-2">
        <Activity size={32} className="text-blue-400" />
        <h1 className="text-xl font-bold tracking-tight">Voice Vibe Coder</h1>
        <p className="text-sm opacity-70">Start talking to your AI pair programmer</p>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <VibeVisualizer analyserNode={null} isActive={status === 'listening'} />
          
          <button 
            onClick={toggleConnection}
            className={`absolute z-10 w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
              status !== 'disconnected'
                ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 shadow-red-500/50' 
                : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
            }`}
          >
            {status !== 'disconnected' ? <MicOff size={24} /> : <Mic size={24} />}
          </button>
        </div>
        
        <div className="mt-12 text-center space-y-2">
          <div className={`px-4 py-1.5 rounded-full text-xs font-medium border inline-flex items-center gap-2 ${
            status === 'listening' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 
            status === 'connecting' ? 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400' :
            'border-zinc-500/30 bg-zinc-500/10 text-zinc-400'
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              status === 'listening' ? 'bg-emerald-400 animate-pulse' : 
              status === 'connecting' ? 'bg-yellow-400 animate-pulse' : 
              'bg-zinc-500'
            }`}></span>
            {status === 'listening' ? 'Listening...' : status === 'connecting' ? 'Connecting...' : 'Disconnected'}
          </div>
        </div>
      </div>
    </div>
  );
}

// Global declaration for VS Code Webview API
declare global {
  function acquireVsCodeApi(): { postMessage: (msg: any) => void };
}
