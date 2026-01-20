import { useState, useMemo } from 'react';
import { VscClose, VscSearch, VscCopy, VscCheck } from 'react-icons/vsc';

interface JsonViewerProps {
  json: unknown;
  columnName: string;
  onClose: () => void;
}

export default function JsonViewer({ json, columnName, onClose }: JsonViewerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const formattedJson = useMemo(() => {
    try {
      if (typeof json === 'string') {
        const parsed = JSON.parse(json);
        return JSON.stringify(parsed, null, 2);
      }
      return JSON.stringify(json, null, 2);
    } catch {
      return String(json);
    }
  }, [json]);

  const highlightedJson = useMemo(() => {
    if (!searchQuery.trim()) {
      return formattedJson;
    }

    const regex = new RegExp(`(${escapeRegex(searchQuery)})`, 'gi');
    return formattedJson.replace(regex, '###HIGHLIGHT_START###$1###HIGHLIGHT_END###');
  }, [formattedJson, searchQuery]);

  const matchCount = useMemo(() => {
    if (!searchQuery.trim()) return 0;
    const regex = new RegExp(escapeRegex(searchQuery), 'gi');
    return (formattedJson.match(regex) || []).length;
  }, [formattedJson, searchQuery]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        className="bg-wb-panel border border-wb-border rounded-lg shadow-2xl w-[800px] max-w-[90vw] max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-wb-border">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-wb-text">JSON Viewer</h2>
            <span className="text-sm text-wb-muted">Column: {columnName}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2 py-1 bg-wb-sidebar hover:bg-wb-border rounded text-sm transition-colors"
              title="Copy to clipboard"
            >
              {copied ? (
                <>
                  <VscCheck size={14} className="text-wb-success" />
                  <span className="text-wb-success">Copied!</span>
                </>
              ) : (
                <>
                  <VscCopy size={14} />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-wb-border rounded transition-colors"
              title="Close (Esc)"
            >
              <VscClose size={20} />
            </button>
          </div>
        </div>

        <div className="px-4 py-2 border-b border-wb-border flex items-center gap-3">
          <div className="relative flex-1">
            <VscSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-wb-muted" />
            <input
              type="text"
              placeholder="Search in JSON..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              className="w-full bg-wb-bg border border-wb-border rounded pl-9 pr-3 py-1.5 text-sm text-wb-text focus:border-wb-accent focus:outline-none"
            />
          </div>
          {searchQuery && (
            <span className="text-sm text-wb-muted">
              {matchCount} match{matchCount !== 1 ? 'es' : ''}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-auto p-4 bg-wb-bg">
          <pre className="text-sm font-mono whitespace-pre-wrap break-words text-wb-text">
            <JsonSyntaxHighlight text={highlightedJson} />
          </pre>
        </div>

        <div className="px-4 py-2 border-t border-wb-border text-xs text-wb-muted flex justify-between">
          <span>{formattedJson.split('\n').length} lines</span>
          <span>{formattedJson.length} characters</span>
        </div>
      </div>
    </div>
  );
}

function JsonSyntaxHighlight({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <>
      {lines.map((line, lineIdx) => (
        <div key={lineIdx}>
          <JsonLineHighlight line={line} />
        </div>
      ))}
    </>
  );
}

function JsonLineHighlight({ line }: { line: string }) {
  const parts = line.split(/(###HIGHLIGHT_START###|###HIGHLIGHT_END###)/);
  let inHighlight = false;
  
  return (
    <>
      {parts.map((part, idx) => {
        if (part === '###HIGHLIGHT_START###') {
          inHighlight = true;
          return null;
        }
        if (part === '###HIGHLIGHT_END###') {
          inHighlight = false;
          return null;
        }
        
        if (inHighlight) {
          return (
            <span key={idx} className="bg-yellow-500/40 text-yellow-200 rounded px-0.5">
              {colorizeJsonPart(part)}
            </span>
          );
        }
        
        return <span key={idx}>{colorizeJsonPart(part)}</span>;
      })}
    </>
  );
}

function colorizeJsonPart(text: string): React.ReactNode {
  const elements: React.ReactNode[] = [];
  
  const tokenRegex = /("(?:[^"\\]|\\.)*")\s*:|("(?:[^"\\]|\\.)*")|(-?\d+\.?\d*(?:[eE][+-]?\d+)?)|(\btrue\b|\bfalse\b)|(\bnull\b)|([{}\[\],:])/g;
  
  let lastIndex = 0;
  let match;
  
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      elements.push(text.slice(lastIndex, match.index));
    }
    
    const [fullMatch, key, string, number, boolean, nullVal, punctuation] = match;
    
    if (key) {
      elements.push(
        <span key={match.index} className="text-purple-400">{key.slice(0, -1)}</span>,
        <span key={match.index + 'colon'} className="text-gray-400">:</span>
      );
    } else if (string) {
      elements.push(
        <span key={match.index} className="text-green-400">{string}</span>
      );
    } else if (number) {
      elements.push(
        <span key={match.index} className="text-blue-400">{number}</span>
      );
    } else if (boolean) {
      elements.push(
        <span key={match.index} className="text-orange-400">{boolean}</span>
      );
    } else if (nullVal) {
      elements.push(
        <span key={match.index} className="text-red-400">{nullVal}</span>
      );
    } else if (punctuation) {
      elements.push(
        <span key={match.index} className="text-gray-400">{punctuation}</span>
      );
    } else {
      elements.push(fullMatch);
    }
    
    lastIndex = match.index + fullMatch.length;
  }
  
  if (lastIndex < text.length) {
    elements.push(text.slice(lastIndex));
  }
  
  return elements.length > 0 ? elements : text;
}

function escapeRegex(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
