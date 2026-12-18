import { current, state } from "./store";
export function output(format: string, single: boolean) {
  const n = current(),
    { page, p } = state.getState(),
    pages = single ? [n.pages[page]] : n.pages;
  if (format === "TXT" || format === "Markdown") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          (format === "Markdown" ? "# " + n.title + "\n\n" : "") +
            pages.join("\n\n"),
        ],
        { type: "text/plain;charset=utf-8" },
      ),
    );
    a.download =
      n.title +
      (single ? "-" + (page + 1) : "") +
      (format === "TXT" ? ".txt" : ".md");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  } else {
    const root = document.createElement("div");
    root.id = "print";
    pages.forEach((s, i) => {
      const sheet = document.createElement("section");
      sheet.className = "paper p" + n.paper;
      sheet.style.fontFamily = p.font;
      sheet.style.lineHeight = String(p.line);
      sheet.textContent = s;
      const foot = document.createElement("footer");
      foot.textContent = String(single ? page + 1 : i + 1);
      sheet.append(foot);
      root.append(sheet);
    });
    document.body.append(root);
    window.print();
    root.remove();
  }
}
