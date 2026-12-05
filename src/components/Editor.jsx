import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

// StarterKit (TipTap v3) already includes Bold, Italic, Underline, Headings and lists.
const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2] },
    codeBlock: false,
    code: false,
    link: false,
  }),
];

function ToolButton({ editor, label, title, isActive, onRun }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={isActive}
      className={isActive ? "tool active" : "tool"}
      onMouseDown={(e) => e.preventDefault()} // keep the editor selection
      onClick={() => onRun(editor.chain().focus()).run()}
    >
      {label}
    </button>
  );
}

export default function Editor({ initialContent, onChange }) {
  const editor = useEditor({
    extensions,
    content: initialContent || "<p></p>",
    shouldRerenderOnTransaction: true, // toolbar "active" states follow the cursor
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  if (!editor) return null;

  const tools = [
    { label: <b>B</b>, title: "Bold (Ctrl/Cmd+B)", active: editor.isActive("bold"), run: (c) => c.toggleBold() },
    { label: <i>I</i>, title: "Italic (Ctrl/Cmd+I)", active: editor.isActive("italic"), run: (c) => c.toggleItalic() },
    { label: <u>U</u>, title: "Underline (Ctrl/Cmd+U)", active: editor.isActive("underline"), run: (c) => c.toggleUnderline() },
    "sep",
    { label: "Text", title: "Normal text", active: editor.isActive("paragraph"), run: (c) => c.setParagraph() },
    { label: "H1", title: "Heading 1", active: editor.isActive("heading", { level: 1 }), run: (c) => c.toggleHeading({ level: 1 }) },
    { label: "H2", title: "Heading 2", active: editor.isActive("heading", { level: 2 }), run: (c) => c.toggleHeading({ level: 2 }) },
    "sep",
    { label: "• List", title: "Bulleted list", active: editor.isActive("bulletList"), run: (c) => c.toggleBulletList() },
    { label: "1. List", title: "Numbered list", active: editor.isActive("orderedList"), run: (c) => c.toggleOrderedList() },
    "sep",
    { label: "↶", title: "Undo (Ctrl/Cmd+Z)", active: false, run: (c) => c.undo() },
    { label: "↷", title: "Redo (Ctrl/Cmd+Shift+Z)", active: false, run: (c) => c.redo() },
  ];

  return (
    <div className="editor">
      <div className="toolbar" role="toolbar" aria-label="Formatting">
        {tools.map((t, i) =>
          t === "sep" ? (
            <span key={i} className="sep" />
          ) : (
            <ToolButton key={i} editor={editor} label={t.label} title={t.title} isActive={t.active} onRun={t.run} />
          )
        )}
      </div>
      <EditorContent editor={editor} className="editor-body" />
    </div>
  );
}
