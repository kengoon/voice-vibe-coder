import * as vscode from 'vscode';
import * as path from 'path';
import { Type, FunctionDeclaration } from '@google/genai';

export const toolDeclarations: FunctionDeclaration[] = [
  {
    name: "get_editor_context",
    description: "Returns the text currently visible in the active editor, including file name and language.",
  },
  {
    name: "create_file",
    description: "Creates a new file at the given path (relative to the workspace root) with the given content. Use this when the user asks to create a new file.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        filePath: {
          type: Type.STRING,
          description: "The relative path (from workspace root) of the file to create, e.g. 'src/utils/helper.ts'."
        },
        content: {
          type: Type.STRING,
          description: "The full content to write into the new file."
        }
      },
      required: ["filePath", "content"]
    }
  },
  {
    name: "apply_code_change",
    description: "Applies a code change to the active editor. Replaces lines between startLine and endLine with newContent. Lines are 1-indexed. If startLine and endLine are omitted, replaces the entire file.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        startLine: {
          type: Type.INTEGER,
          description: "Optional. 1-indexed start line to replace. Inclusive."
        },
        endLine: {
          type: Type.INTEGER,
          description: "Optional. 1-indexed end line to replace. Inclusive."
        },
        newContent: {
          type: Type.STRING,
          description: "The new code content to insert."
        }
      },
      required: ["newContent"]
    }
  }
];

export async function executeToolCall(name: string, args: any): Promise<any> {
  if (name === 'get_editor_context') {
    const editor = vscode.window.activeTextEditor || vscode.window.visibleTextEditors[0];
    if (!editor) {
      return { error: 'No active editor found. Please open a file.' };
    }
    const document = editor.document;
    const selection = editor.selection;
    return {
      fileName: document.fileName,
      languageId: document.languageId,
      content: document.getText(),
      cursorPosition: { line: selection.active.line + 1, character: selection.active.character }
    };
  }

  if (name === 'create_file') {
    const { filePath, content } = args;
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return { error: 'No workspace folder open.' };
    }
    const rootUri = workspaceFolders[0].uri;
    const fileUri = vscode.Uri.joinPath(rootUri, filePath);
    const encoder = new TextEncoder();
    await vscode.workspace.fs.writeFile(fileUri, encoder.encode(content));
    // Open the new file in the editor
    const doc = await vscode.workspace.openTextDocument(fileUri);
    await vscode.window.showTextDocument(doc);
    return { success: true, path: fileUri.fsPath };
  }

  if (name === 'apply_code_change') {
    const editor = vscode.window.activeTextEditor || vscode.window.visibleTextEditors[0];
    if (!editor) {
      return { error: 'No active editor found. Please open a file.' };
    }
    const document = editor.document;
    const { startLine, endLine, newContent } = args;
    const edit = new vscode.WorkspaceEdit();
    if (startLine && endLine) {
      const range = new vscode.Range(
        new vscode.Position(startLine - 1, 0),
        new vscode.Position(endLine, 0)
      );
      edit.replace(document.uri, range, newContent);
    } else {
      const lastLine = document.lineAt(document.lineCount - 1);
      const range = new vscode.Range(
        new vscode.Position(0, 0),
        new vscode.Position(document.lineCount - 1, lastLine.text.length)
      );
      edit.replace(document.uri, range, newContent);
    }
    const success = await vscode.workspace.applyEdit(edit);
    return { success };
  }

  return { error: `Unknown tool: ${name}` };
}
