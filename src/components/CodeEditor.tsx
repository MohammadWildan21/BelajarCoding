import { useEffect, useRef } from 'react';
import {
  Compartment,
  EditorState,
  RangeSetBuilder,
  StateEffect,
  StateField,
} from '@codemirror/state';
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  type DecorationSet,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import type { ThemeMode } from '../lib/storage';

interface CodeEditorProps {
  value: string;
  onChange?: (next: string) => void;
  readOnly?: boolean;
  theme: ThemeMode;
  highlightedLines?: number[];
  errorLine?: number | null;
  interactiveLines?: boolean;
  onLineClick?: (lineNumber: number) => void;
  onRunShortcut?: () => void;
  ariaLabel?: string;
}

const setHighlightEffect = StateEffect.define<{
  inspected: number[];
  errorLine: number | null;
  interactive: boolean;
}>();

const lineHighlightField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setHighlightEffect)) {
        const { inspected, errorLine, interactive } = effect.value;
        const inspectedSet = new Set(inspected);
        const builder = new RangeSetBuilder<Decoration>();

        for (let lineNo = 1; lineNo <= tr.state.doc.lines; lineNo += 1) {
          const classes: string[] = [];
          if (interactive) classes.push('cm-line-block-hover');
          if (inspectedSet.has(lineNo)) classes.push('cm-line-inspected');
          if (errorLine === lineNo) classes.push('cm-line-error');
          if (classes.length > 0) {
            const line = tr.state.doc.line(lineNo);
            builder.add(
              line.from,
              line.from,
              Decoration.line({ attributes: { class: classes.join(' ') } })
            );
          }
        }
        return builder.finish();
      }
    }
    return decorations.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

const lightHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.controlKeyword], color: '#1e3a8a', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: '#166534' },
  { tag: [tags.number, tags.bool, tags.null], color: '#9a3412' },
  { tag: [tags.comment], color: '#64748b', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#0f172a', fontWeight: '600' },
  { tag: [tags.className, tags.typeName], color: '#1d4ed8' },
  { tag: [tags.operator, tags.punctuation], color: '#334155' },
]);

const darkHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.controlKeyword], color: '#93c5fd', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: '#86efac' },
  { tag: [tags.number, tags.bool, tags.null], color: '#fdba74' },
  { tag: [tags.comment], color: '#94a3b8', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#f8fafc', fontWeight: '600' },
  { tag: [tags.className, tags.typeName], color: '#60a5fa' },
  { tag: [tags.operator, tags.punctuation], color: '#cbd5e1' },
]);

function buildThemeExtension(theme: ThemeMode) {
  const isDark = theme === 'dark';
  return [
    EditorView.theme(
      {
        '&': {
          backgroundColor: isDark ? '#0b1120' : '#ffffff',
          color: isDark ? '#e2e8f0' : '#0f172a',
          height: '100%',
        },
        '.cm-content': {
          caretColor: isDark ? '#60a5fa' : '#1e3a8a',
          padding: '12px 0',
        },
        '.cm-gutters': {
          backgroundColor: isDark ? '#0f172a' : '#f8fafc',
          color: isDark ? '#64748b' : '#64748b',
          borderRight: isDark ? '1px solid #1e293b' : '1px solid #e2e8f0',
          paddingRight: '4px',
        },
        '.cm-activeLine': {
          backgroundColor: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(30, 58, 138, 0.04)',
        },
        '.cm-activeLineGutter': {
          backgroundColor: isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(30, 58, 138, 0.08)',
          color: isDark ? '#cbd5e1' : '#0f172a',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
          backgroundColor: isDark ? 'rgba(59, 130, 246, 0.35)' : 'rgba(30, 58, 138, 0.18)',
        },
      },
      { dark: isDark }
    ),
    syntaxHighlighting(isDark ? darkHighlightStyle : lightHighlightStyle),
  ];
}

export function CodeEditor({
  value,
  onChange,
  readOnly = false,
  theme,
  highlightedLines = [],
  errorLine = null,
  interactiveLines = false,
  onLineClick,
  onRunShortcut,
  ariaLabel = 'Editor kode Python',
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompRef = useRef(new Compartment());
  const readOnlyCompRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onLineClickRef = useRef(onLineClick);
  const onRunShortcutRef = useRef(onRunShortcut);

  onChangeRef.current = onChange;
  onLineClickRef.current = onLineClick;
  onRunShortcutRef.current = onRunShortcut;

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        indentOnInput(),
        bracketMatching(),
        python(),
        EditorView.lineWrapping,
        lineHighlightField,
        themeCompRef.current.of(buildThemeExtension(theme)),
        readOnlyCompRef.current.of([
          EditorState.readOnly.of(readOnly),
          EditorView.editable.of(!readOnly),
        ]),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              if (onRunShortcutRef.current) {
                onRunShortcutRef.current();
                return true;
              }
              return false;
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && onChangeRef.current) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.domEventHandlers({
          mousedown(event, view) {
            if (!onLineClickRef.current) return false;
            const pos = view.posAtCoords({ x: event.clientX, y: event.clientY });
            if (pos !== null) {
              const lineNumber = view.state.doc.lineAt(pos).number;
              onLineClickRef.current(lineNumber);
            }
            return false;
          },
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Inisialisasi sekali; pembaruan dinamis dikirim via compartment / dispatch di bawah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronisasi dokumen saat berpindah tahap/pelajaran atau reset kode
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  // Sinkronisasi tema terang/gelap
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompRef.current.reconfigure(buildThemeExtension(theme)),
    });
  }, [theme]);

  // Sinkronisasi mode baca saja
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: readOnlyCompRef.current.reconfigure([
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
      ]),
    });
  }, [readOnly]);

  // Sinkronisasi sorotan baris (blok Tahap 3 & baris error)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setHighlightEffect.of({
        inspected: highlightedLines,
        errorLine,
        interactive: interactiveLines,
      }),
    });
  }, [highlightedLines, errorLine, interactiveLines, value]);

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[240px] w-full overflow-hidden rounded-md border border-slate-200 dark:border-slate-800"
    />
  );
}
