import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import TitleScreen from "@/gallery/hud/TitleScreen";
import { HUD_FONT_SIZE } from "@/gallery/hud/scale";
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
      <button
        onClick={goClassic}
        style={{ fontSize: HUD_FONT_SIZE }}
        className="absolute bottom-[1.4em] right-[1.6em] h-[2.6em] rounded-[0.75em] border-[3px] border-arcade-ink bg-white px-[1.2em] text-[0.9em] font-semibold text-arcade-ink shadow-[0_0.25em_0_#1B1F33] transition-transform hover:-translate-y-0.5"
      >
        Classic site
      </button>
    </div>
  );
};

export default Gallery;
