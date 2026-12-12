// One base size for everything drawn over the 3D view. HUD pieces size themselves in `em`, so
// they all grow together with the window: about 17px on a 1280px-wide window, 23px at 1920px.
// On phones it bottoms out at 12px so the HUD leaves room for the view.
export const HUD_FONT_SIZE = "clamp(12px, 0.9vw + 6px, 28px)";

/** Keeps HUD pieces clear of the notch, rounded corners and home indicator (the 3D view itself runs edge to edge). */
export const SAFE_AREA = {
  top: "env(safe-area-inset-top)",
  right: "env(safe-area-inset-right)",
  bottom: "env(safe-area-inset-bottom)",
  left: "env(safe-area-inset-left)",
} as const;
