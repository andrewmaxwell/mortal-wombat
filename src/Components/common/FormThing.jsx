import {lazy, Suspense} from 'react';

const Editor = lazy(() => import('@monaco-editor/react'));

const TextField = ({value = '', onChange}) => (
  <input type="text" value={value} onChange={(e) => onChange(e.target.value)} />
);

const NumberField = ({value = '', onChange}) => (
  <input
    type="number"
    value={value}
    onChange={(e) => onChange(e.target.value)}
  />
);

const Checkbox = ({value = false, onChange}) => (
  <input
    type="checkbox"
    checked={value}
    onChange={(e) => onChange(e.target.checked)}
  />
);

const Select = ({value, onChange, options}) => (
  <select value={value} onChange={(e) => onChange(e.target.value)}>
    <option></option>
    {options.map(({label, value}) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </select>
);

const editorOptions = {minimap: {enabled: false}};

// Monaco's right-click Paste reads the clipboard with navigator.clipboard.readText,
// which browsers can refuse (no permission, or no support), and then it silently
// does nothing. Ctrl/Cmd+V always works, so say that instead. This replaces
// Monaco's Paste command, so it pastes into the editor the menu was opened on.
let menuEditor;
let pasteOverridden = false;
const onMount = (editor, monaco) => {
  editor.onContextMenu(() => (menuEditor = editor));
  if (pasteOverridden) return;
  pasteOverridden = true;
  monaco.editor.registerCommand('editor.action.clipboardPasteAction', () => {
    const editor = menuEditor;
    if (!editor) return;
    const read = navigator.clipboard?.readText?.() ?? Promise.reject();
    return read.then(
      (text) => {
        editor.focus();
        editor.trigger('keyboard', 'paste', {text});
      },
      () =>
        alert(
          "Your browser didn't let the editor read the clipboard. Paste with Ctrl+V (⌘V on a Mac) instead.",
        ),
    );
  });
};

export const Code = ({value, onChange}) => (
  <Suspense fallback="Loading...">
    <Editor
      height={200}
      width={800}
      theme="vs-dark"
      defaultLanguage="javascript"
      value={value ?? ''}
      onChange={onChange}
      onMount={onMount}
      options={editorOptions}
    />
  </Suspense>
);

const inputs = {
  text: TextField,
  number: NumberField,
  checkbox: Checkbox,
  select: Select,
  code: Code,
};

export const FormThing = ({fields, data, defaults, onChange}) =>
  fields.map(({prop, label, type, info, show, options, validate}) => {
    if (show && !show(data)) return null;
    const Field = inputs[type];
    const value = data?.[prop] === undefined ? defaults?.[prop] : data?.[prop];
    const error = validate?.(value);
    return (
      <div key={prop} title={info}>
        <label>{label}</label>
        <Field
          value={value}
          onChange={(val) => onChange(val, prop)}
          options={options}
        />

        {defaults && value !== defaults?.[prop] && (
          <button
            onClick={() => onChange(null, prop)}
            title={`Click to reset ${label} to ${JSON.stringify(
              defaults?.[prop],
            )}`}
          >
            Reset
          </button>
        )}

        {error && <div className="fieldError">{error}</div>}
      </div>
    );
  });
