const TITLE_STYLE = "text-sm font-semibold text-slate-950";
const DETAIL_STYLE = "mt-0.5 text-xs text-slate-600";
const ACTION_STYLE = "mt-2 border-t border-slate-200 pt-2 text-xs font-medium text-blue-700";

export function createInterchangePopup({ name, zone, note, action }: {
  name: string;
  zone: number;
  note?: string;
  action?: string;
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
  if (action) addLine(action, ACTION_STYLE);

  return content;
}
