import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as vscode from 'vscode';

export class AudioRecorder extends EventEmitter {
  private process: ChildProcess | null = null;
  private isActive: boolean = false;

  public start(outputChannel: vscode.OutputChannel) {
    if (this.isActive) return;
    this.isActive = true;

    try {
      outputChannel.appendLine('[AudioRecorder] Spawning arecord process (16kHz)...');
      this.process = spawn('arecord', ['-f', 'S16_LE', '-r', '16000', '-c', '1', '-t', 'raw']);

      if (this.process.stdout) {
        this.process.stdout.on('data', (data: Buffer) => {
          this.emit('audio', data);
        });
      }

      this.process.on('error', (err) => {
        outputChannel.appendLine(`[AudioRecorder] CRITICAL ERROR: ${err.message}`);
        this.emit('error', err);
      });

      this.process.stderr?.on('data', (data) => {
        outputChannel.appendLine(`[AudioRecorder] arecord output: ${data.toString()}`);
      });

    } catch (err: any) {
      outputChannel.appendLine(`[AudioRecorder] CATCH BLK: ${err.message}`);
      this.emit('error', err);
    }
  }

  public stop() {
    if (!this.isActive) return;
    this.isActive = false;

    if (this.process) {
      this.process.kill('SIGKILL');
      this.process = null;
    }
  }
}
