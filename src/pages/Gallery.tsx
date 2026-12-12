import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import TitleScreen from "@/gallery/hud/TitleScreen";
import { HUD_FONT_SIZE, SAFE_AREA } from "@/gallery/hud/scale";
import { isTouchDevice } from "@/gallery/player/touchInput";
import { canOverride, checkGallerySupport } from "@/gallery/deviceCheck";
import { getViewPreference, setViewPreference } from "@/gallery/viewPreference";
import { setSoundOn, soundStarted, soundWanted } from "@/gallery/sound";
import { useGalleryStore } from "@/gallery/store";

// The 3D world is its own chunk so the classic site never downloads it.
const loadWorld = () => import("@/gallery/World");
const World = lazy(loadWorld);

function shouldUseClassic(): boolean {
  const preference = getViewPreference();
  if (preference === "classic") return true;
  const support = checkGallerySupport();
  if (support.supported) return false;
  // A visitor who explicitly chose the gallery can override soft limits, but not missing WebGL.
  return !(preference === "gallery" && support.reason && canOverride(support.reason));
}

const Gallery = () => {
  const navigate = useNavigate();
  const [useClassic] = useState(shouldUseClassic);
  const [worldReady, setWorldReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const overlayOpen = useGalleryStore((state) => state.openExhibit !== null || state.openPhoto !== null || state.mapOpen);
  const touch = isTouchDevice();

  // While the gallery is up, the page colour behind it (what phone browsers tint their bars and
  // overscroll with) matches the 3D view's background.
  useEffect(() => {
    if (!started) return;
    const previous = document.documentElement.style.backgroundColor;
    document.documentElement.style.backgroundColor = "#232842";
    return () => {
      document.documentElement.style.backgroundColor = previous;
    };
  }, [started]);

  // Sound belongs to the gallery: it stops when you leave for the classic page and comes back
  // when you return (if it was playing before and you haven't muted it). Neither changes the
  // remembered on/off choice.
  useEffect(() => {
    if (useClassic) return;
    if (soundStarted() && soundWanted()) {
      setSoundOn(true);
      useGalleryStore.getState().setMuted(false);
    }
    return () => {
      setSoundOn(false);
      useGalleryStore.getState().setMuted(true);
    };
  }, [useClassic]);

  useEffect(() => {
    if (useClassic) return;
    let cancelled = false;
    loadWorld().then(
      () => !cancelled && setWorldReady(true),
      () => !cancelled && setLoadFailed(true), // e.g. offline: offer the simple site instead
    );
    return () => {
      cancelled = true;
    };
  }, [useClassic]);

  if (useClassic) return <Navigate to="/classic" replace />;

  const goClassic = () => {
    setViewPreference("classic");
    navigate("/classic");
  };

  if (!started) {
    return (
      <TitleScreen
        ready={worldReady}
        failed={loadFailed}
        onStart={() => {
          setViewPreference("gallery");
          // This click counts as the gesture browsers need, so sound starts here unless turned off before.
          if (soundWanted()) {
            setSoundOn(true);
            useGalleryStore.getState().setMuted(false);
          }
          setStarted(true);
        }}
        onClassic={goClassic}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-arcade-void">
      {/* The 3D scene means nothing to a screen reader; say what it is and where the text version is. */}
      <p className="sr-only">
        An interactive 3D gallery of Siddhant Srivastava's experience and projects, walked through as a puppy. Every exhibit is also on the simple
        version of the site, linked by the Classic site button.
      </p>
      <Suspense fallback={null}>
        <World />
      </Suspense>
      {/* Bottom right on computers; on phones it sits under the sound button, out of the controls' way. */}
      <div className="pointer-events-none absolute" style={{ fontSize: HUD_FONT_SIZE, ...SAFE_AREA }}>
        <button
          hidden={touch && overlayOpen}
          onClick={goClassic}
          className={`pointer-events-auto absolute rounded-[0.75em] border-[3px] border-arcade-ink bg-white font-semibold text-arcade-ink shadow-[0_0.25em_0_#1B1F33] transition-transform hover:-translate-y-0.5 ${touch ? "right-[1.75em] top-[16.9em] h-[2.4em] px-[0.8em] text-[0.8em]" : "bottom-[1.4em] right-[1.6em] h-[2.6em] px-[1.2em] text-[0.9em]"}`}
        >
          Classic site
        </button>
      </div>
    </div>
  );
};

export default Gallery;
