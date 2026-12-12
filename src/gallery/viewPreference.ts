// Remembers whether the visitor last chose the 3D gallery or the classic site.

export type ViewPreference = "gallery" | "classic";

const STORAGE_KEY = "sid-portfolio:view";

export function getViewPreference(): ViewPreference | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "gallery" || value === "classic" ? value : null;
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); treat as no preference.
    return null;
  }
}

export function setViewPreference(view: ViewPreference): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // Ignore: the choice just won't be remembered.
  }
}
