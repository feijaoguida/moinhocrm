"use client";

import LinkExtension from "@tiptap/extension-link";
import UnderlineExtension from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";

function isSafeLinkUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Escreva o conteúdo formatado...",
  minHeightClass = "min-h-[180px]",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      UnderlineExtension,
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer",
        },
      }),
    ],
    content: value || "<p></p>",
    editorProps: {
      attributes: {
        class: `prose prose-sm max-w-none focus:outline-none px-3 py-2.5 text-sm text-[var(--theme-on-surface,#241F21)] ${minHeightClass}`,
        "aria-label": placeholder,
      },
    },
    onUpdate({ editor: currentEditor }) {
      onChange(currentEditor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const normalized = value || "<p></p>";
    if (editor.getHTML() !== normalized) {
      editor.commands.setContent(normalized, { emitUpdate: false });
    }
  }, [editor, value]);

  function handleSetLink() {
    if (!editor) return;
    const previousUrl = (editor.getAttributes("link").href as string | undefined) ?? "";
    const url = window.prompt("Informe o link (/caminho ou https://...):", previousUrl);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!isSafeLinkUrl(url)) {
      window.alert("Informe uma URL válida (/caminho, https://, mailto: ou tel:).");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  const btnCls = (active: boolean) =>
    `rounded px-2 py-1 text-xs font-semibold transition-colors ${
      active
        ? "bg-[var(--theme-primary,#241F21)] text-white"
        : "bg-white text-[var(--theme-on-surface,#241F21)] hover:bg-[#E5E7EB] border border-[var(--theme-outline,#D4D6D9)]"
    }`;

  return (
    <div className="overflow-hidden rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white focus-within:border-[var(--theme-action,#F58321)] focus-within:ring-1 focus-within:ring-[#F58321]">
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-2 py-1.5">
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnCls(Boolean(editor?.isActive("heading", { level: 2 })))}
          title="Título H2"
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnCls(Boolean(editor?.isActive("heading", { level: 3 })))}
          title="Subtítulo H3"
        >
          H3
        </button>
        <span className="mx-1 h-4 w-px bg-[#D4D6D9]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={btnCls(Boolean(editor?.isActive("bold")))}
          title="Negrito"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={btnCls(Boolean(editor?.isActive("italic")))}
          title="Itálico"
        >
          <em>I</em>
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          className={btnCls(Boolean(editor?.isActive("underline")))}
          title="Sublinhado"
        >
          <u>U</u>
        </button>
        <span className="mx-1 h-4 w-px bg-[#D4D6D9]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          className={btnCls(Boolean(editor?.isActive("bulletList")))}
          title="Lista com marcadores"
        >
          • Lista
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          className={btnCls(Boolean(editor?.isActive("orderedList")))}
          title="Lista numerada"
        >
          1. Lista
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          className={btnCls(Boolean(editor?.isActive("blockquote")))}
          title="Citação"
        >
          “Citação”
        </button>
        <button
          type="button"
          onClick={handleSetLink}
          className={btnCls(Boolean(editor?.isActive("link")))}
          title="Inserir ou editar link"
        >
          Link
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
