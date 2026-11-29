import { ChildProcessWithoutNullStreams, spawn } from 'child_process';
import { EventEmitter } from 'events';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export type SpeechEvent =
  | { type: 'ready'; recognizer: string }
  | { type: 'level'; level: number }
  | { type: 'hypothesized'; text: string }
  | { type: 'recognized'; text: string }
  | { type: 'error'; message: string };

function buildPhraseList(scriptText: string): string[] {
  const words = scriptText
    .replace(/[\r\n]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, ''))
    .filter((w) => w.length > 0);

  const seen = new Set<string>();
  const phrases: string[] = [];

  const add = (p: string) => {
    const key = p.toLowerCase();
    if (!seen.has(key) && phrases.length < 1500) {
      seen.add(key);
      phrases.push(p);
    }
  };

  for (let i = 0; i < words.length; i++) {
    add(words[i]);
    if (i + 1 < words.length) add(`${words[i]} ${words[i + 1]}`);
    if (i + 2 < words.length) add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }

  return phrases;
}

function buildPsScript(phrasesPath: string | null): string {
  const escapedPath = phrasesPath ? phrasesPath.replace(/\\/g, '\\\\') : '';
  return `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @"
using System;
using System.IO;
using System.Speech.Recognition;
using System.Threading;

public class NotchSpeechRunner {
    private static string Escape(string s) {
        return s.Replace("\\\\", "\\\\\\\\").Replace("\\"", "\\\\\\"").Replace("\\r", " ").Replace("\\n", " ");
    }

    public static void Run(string phrasesFile) {
        var recs = SpeechRecognitionEngine.InstalledRecognizers();
        if (recs.Count == 0) {
            Console.WriteLine("{\\"type\\":\\"error\\",\\"message\\":\\"No Windows Speech Recognizer installed\\"}");
            Console.Out.Flush();
            return;
        }
        using (var rec = new SpeechRecognitionEngine(recs[0])) {
            var dict = new DictationGrammar();
            dict.Weight = 0.25f;
            rec.LoadGrammar(dict);

            if (!string.IsNullOrEmpty(phrasesFile) && File.Exists(phrasesFile)) {
                var lines = File.ReadAllLines(phrasesFile);
                if (lines.Length > 0) {
                    var choices = new Choices(lines);
                    var scriptGrammar = new Grammar(new GrammarBuilder(choices));
                    scriptGrammar.Weight = 1.0f;
                    rec.LoadGrammar(scriptGrammar);
                }
            }

            rec.BabbleTimeout = TimeSpan.FromSeconds(0);
            rec.InitialSilenceTimeout = TimeSpan.FromSeconds(0);
            rec.EndSilenceTimeout = TimeSpan.FromMilliseconds(150);
            rec.EndSilenceTimeoutAmbiguous = TimeSpan.FromMilliseconds(220);
            rec.SetInputToDefaultAudioDevice();

            rec.AudioLevelUpdated += (s, e) => {
                Console.WriteLine("{\\"type\\":\\"level\\",\\"level\\":" + e.AudioLevel + "}");
                Console.Out.Flush();
            };

            rec.SpeechHypothesized += (s, e) => {
                if (e.Result != null && !string.IsNullOrEmpty(e.Result.Text)) {
                    Console.WriteLine("{\\"type\\":\\"hypothesized\\",\\"text\\":\\"" + Escape(e.Result.Text) + "\\"}");
                    Console.Out.Flush();
                }
            };

            rec.SpeechRecognized += (s, e) => {
                if (e.Result != null && !string.IsNullOrEmpty(e.Result.Text) && e.Result.Confidence >= 0.2f) {
                    Console.WriteLine("{\\"type\\":\\"recognized\\",\\"text\\":\\"" + Escape(e.Result.Text) + "\\"}");
                    Console.Out.Flush();
                }
            };

            rec.RecognizeAsync(RecognizeMode.Multiple);
            Console.WriteLine("{\\"type\\":\\"ready\\",\\"recognizer\\":\\"" + Escape(recs[0].Name) + "\\"}");
            Console.Out.Flush();

            while (true) {
                Thread.Sleep(250);
            }
        }
    }
}
"@
[NotchSpeechRunner]::Run("${escapedPath}")
`;
}

export class WindowsSpeechEngine extends EventEmitter {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private buffer = '';
  private scriptPath: string | null = null;
  private phrasesPath: string | null = null;

  start(scriptText = ''): void {
    if (this.proc) this.stop();

    const phrases = buildPhraseList(scriptText);
    if (phrases.length > 0) {
      this.phrasesPath = path.join(os.tmpdir(), `local-notch-phrases-${process.pid}.txt`);
      fs.writeFileSync(this.phrasesPath, phrases.join('\n'), 'utf8');
    }

    this.scriptPath = path.join(os.tmpdir(), `local-notch-speech-${process.pid}.ps1`);
    fs.writeFileSync(this.scriptPath, buildPsScript(this.phrasesPath), 'utf8');

    this.proc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', this.scriptPath],
      { windowsHide: true },
    );

    this.proc.stdout.on('data', (chunk: Buffer) => {
      this.buffer += chunk.toString('utf8');
      const lines = this.buffer.split(/\r?\n/);
      this.buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const evt = JSON.parse(trimmed) as SpeechEvent;
          this.emit('speech', evt);
        } catch {
          // Ignore malformed partial line
        }
      }
    });

    this.proc.stderr.on('data', (chunk: Buffer) => {
      const msg = chunk.toString('utf8').trim();
      if (msg && !msg.startsWith('#< CLIXML')) {
        this.emit('speech', { type: 'error', message: msg });
      }
    });

    this.proc.on('exit', () => {
      this.proc = null;
    });
  }

  stop(): void {
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
    for (const file of [this.scriptPath, this.phrasesPath]) {
      if (file) {
        try {
          fs.unlinkSync(file);
        } catch {
          // Ignore cleanup error
        }
      }
    }
    this.scriptPath = null;
    this.phrasesPath = null;
    this.buffer = '';
  }
}
