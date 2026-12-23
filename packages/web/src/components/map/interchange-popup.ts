const TITLE_STYLE = "text-sm font-semibold text-slate-950";
const DETAIL_STYLE = "mt-0.5 text-xs text-slate-600";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

export function createInterchangePopup({ name, zone, note, action }: {
  name: string;
  zone: number;
  note?: string;
  action?: { label: string; kind: "set" | "remove"; onSelect: () => void };
}): HTMLElement {
  const content = document.createElement("div");

  function addLine(text: string, className: string) {
    const line = document.createElement("div");
    line.className = className;
    line.textContent = text;
    content.append(line);
  }

  addLine(name, TITLE_STYLE);
  addLine(zone === 0 ? "Toll-free" : `Zone ${zone}`, DETAIL_STYLE);
  if (note) addLine(note, "mt-1 text-xs text-amber-800");
  if (action) {
    const actionRow = document.createElement("div");
    actionRow.className = "mt-1.5 border-t border-slate-200 pt-0.5";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inline-flex min-h-7 cursor-pointer items-center gap-1 rounded px-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 focus-visible:outline-2 focus-visible:outline-blue-600";

    const icon = document.createElementNS(SVG_NAMESPACE, "svg");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("class", "size-3 shrink-0");
    icon.setAttribute("viewBox", "0 0 16 16");
    icon.setAttribute("fill", "none");
    const path = document.createElementNS(SVG_NAMESPACE, "path");
    path.setAttribute("d", action.kind === "remove" ? "m5 5 6 6m0-6-6 6" : "M8 4v8M4 8h8");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("stroke-linecap", "round");
    icon.append(path);
    button.append(icon, action.label);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      action.onSelect();
    });
    actionRow.append(button);
    content.append(actionRow);
  }

  return content;
}
