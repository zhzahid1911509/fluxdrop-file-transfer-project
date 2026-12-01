import React, { useRef, useState } from 'react';
import {
  Send,
  Copy,
  Check,
  Bold,
  Italic,
  Underline,
  List,
  Code,
  Trash2,
  FileText,
} from 'lucide-react';
import type { TextMessageItem } from '../types/p2p';
import { copyTextPreservingFormat, sanitizeRichHtml } from '../security/htmlSanitize';

interface TextSharePanelProps {
  connected: boolean;
  peerNickname: string | null;
  messages: TextMessageItem[];
  onSendText: (plainText: string, richHtml: string | null) => Promise<void>;
  onClearMessages: () => void;
}

export const TextSharePanel: React.FC<TextSharePanelProps> = ({
  connected,
  peerNickname,
  messages,
  onSendText,
  onClearMessages,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [hasContent, setHasContent] = useState(false);
  const [isRichDetected, setIsRichDetected] = useState(false);
  const [pastedRawHtml, setPastedRawHtml] = useState<string | null>(null);
  const [pastedPlainText, setPastedPlainText] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const syncEditorState = () => {
    const el = editorRef.current;
    if (!el) return;
    const text = el.innerText;
    setHasContent(text.trim().length > 0 || el.innerHTML.trim().length > 0);
    const hasFormattingTags = /<(b|strong|i|em|u|s|h[1-6]|ul|ol|li|table|pre|code|blockquote|span|font|a)\b/i.test(
      el.innerHTML
    );
    setIsRichDetected(hasFormattingTags);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const html = e.clipboardData.getData('text/html');
    const plain = e.clipboardData.getData('text/plain');

    if (html) {
      e.preventDefault();
      const sanitized = sanitizeRichHtml(html);
      setPastedRawHtml(sanitized);
      setPastedPlainText(plain || null);
      // Insert sanitized HTML preserving exact pasted structure
      document.execCommand('insertHTML', false, sanitized);
      syncEditorState();
    } else if (plain) {
      // Let browser insert plain text natively or insert cleanly preserving whitespace
      setPastedRawHtml(null);
      setPastedPlainText(plain);
      setTimeout(syncEditorState, 0);
    }
  };

  const handleInput = () => {
    // User edited after paste, so clear cached single-paste snapshot and read live DOM
    setPastedRawHtml(null);
    setPastedPlainText(null);
    syncEditorState();
  };

  const execFormat = (cmd: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false);
    setPastedRawHtml(null);
    syncEditorState();
  };

  const handleClearEditor = () => {
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
    }
    setPastedRawHtml(null);
    setPastedPlainText(null);
    setHasContent(false);
    setIsRichDetected(false);
  };

  const handleSend = async () => {
    const el = editorRef.current;
    if (!el || !connected || sending) return;

    const plain = pastedPlainText ?? el.innerText;
    if (!plain && !el.innerHTML.trim()) return;

    const rawHtml = pastedRawHtml ?? el.innerHTML;
    const sanitizedHtml = isRichDetected || pastedRawHtml ? sanitizeRichHtml(rawHtml) : null;

    setSending(true);
    try {
      await onSendText(plain, sanitizedHtml);
      handleClearEditor();
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (msg: TextMessageItem, mode: 'rich' | 'plain') => {
    if (mode === 'plain') {
      await copyTextPreservingFormat(msg.plainText, null);
    } else {
      await copyTextPreservingFormat(msg.plainText, msg.richHtml);
    }
    setCopiedId(`${msg.id}:${mode}`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
      {/* Composer */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
              <FileText className="h-4 w-4 text-sky-500" />
              <span>Send Rich or Plain Text</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Paste from Word, Google Docs, websites, or code editors—formatting is preserved as pasted.
            </p>
          </div>
          {isRichDetected && (
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
              Rich Format
            </span>
          )}
        </div>

        {/* Formatting Toolbar */}
        <div className="mb-2 flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={() => execFormat('bold')}
            title="Bold"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat('italic')}
            title="Italic"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat('underline')}
            title="Underline"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Underline className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat('insertUnorderedList')}
            title="Bullet List"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execFormat('formatBlock')}
            title="Code / Monospace"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Code className="h-3.5 w-3.5" />
          </button>
          <div className="flex-1" />
          {hasContent && (
            <button
              type="button"
              onClick={handleClearEditor}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>

        {/* ContentEditable Rich Paste Area */}
        <div className="relative">
          {!hasContent && (
            <span className="pointer-events-none absolute left-3.5 top-3 text-xs text-slate-400">
              Paste or type any rich text, tables, links, or code here...
            </span>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onPaste={handlePaste}
            onInput={handleInput}
            className="min-h-[180px] max-h-[340px] w-full overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-300 bg-white p-3.5 text-sm outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 [&_a]:text-sky-500 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:rounded-lg [&_pre]:bg-slate-100 [&_pre]:p-2 dark:[&_pre]:bg-slate-900 [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1 dark:[&_td]:border-slate-700 [&_th]:border [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-1 dark:[&_th]:border-slate-700 [&_ul]:list-disc [&_ul]:pl-5"
          />
        </div>

        <button
          type="button"
          disabled={!connected || !hasContent || sending}
          onClick={() => void handleSend()}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          <Send className="h-4 w-4" />
          <span>
            {connected
              ? `Send Text to ${peerNickname ?? 'Peer'}`
              : 'Pair with a Device First'}
          </span>
        </button>
      </section>

      {/* Received & Sent Feed */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold sm:text-base">
            Text Feed ({messages.length})
          </h2>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearMessages}
              className="text-xs text-slate-500 hover:underline"
            >
              Clear feed
            </button>
          )}
        </div>

        {messages.length === 0 ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 dark:border-slate-800">
            Sent and received rich/plain text messages will appear here with original formatting intact.
          </div>
        ) : (
          <div className="max-h-[400px] space-y-3 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl border p-3 text-sm ${
                  m.direction === 'sent'
                    ? 'border-sky-200 bg-sky-50/50 dark:border-sky-900/50 dark:bg-sky-950/20'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60'
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">
                    {m.direction === 'sent' ? 'You' : m.senderNickname} ·{' '}
                    {m.richHtml ? 'Rich Text' : 'Plain Text'} ·{' '}
                    {new Date(m.timestamp).toLocaleTimeString()}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {m.richHtml && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(m, 'rich')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        {copiedId === `${m.id}:rich` ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        Copy Formatted
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleCopy(m, 'plain')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {copiedId === `${m.id}:plain` ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Copy Plain
                    </button>
                  </div>
                </div>

                {m.richHtml ? (
                  <div
                    className="prose prose-sm max-w-none whitespace-pre-wrap break-words dark:prose-invert [&_a]:text-sky-500 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-200/70 [&_pre]:p-2 dark:[&_pre]:bg-slate-900 [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1 dark:[&_td]:border-slate-700 [&_th]:border [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-1 dark:[&_th]:border-slate-700 [&_ul]:list-disc [&_ul]:pl-5"
                    dangerouslySetInnerHTML={{ __html: m.richHtml }}
                  />
                ) : (
                  <pre className="whitespace-pre-wrap break-words font-sans text-sm">
                    {m.plainText}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
