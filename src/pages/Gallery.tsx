import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import TitleScreen from "@/gallery/hud/TitleScreen";
import { canOverride, checkGallerySupport } from "@/gallery/deviceCheck";
import { getViewPreference, setViewPreference } from "@/gallery/viewPreference";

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
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (useClassic) return;
    let cancelled = false;
    loadWorld().then(() => {
      if (!cancelled) setWorldReady(true);
    });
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
        onStart={() => {
          setViewPreference("gallery");
          setStarted(true);
        }}
        onClassic={goClassic}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-arcade-void">
      <Suspense fallback={null}>
        <World />
      </Suspense>
      <div className="pointer-events-none absolute bottom-7 left-8 flex gap-5 rounded-xl border-2 border-arcade-ink bg-white/90 px-4 py-2.5 font-arcade text-[13px] text-arcade-ink">
        <span>
          <b>WASD / arrows</b> drive
        </span>
        <span className="text-arcade-slate">More controls arrive with the exhibits</span>
      </div>
      <button
        onClick={goClassic}
        className="absolute bottom-7 right-8 h-11 rounded-xl border-[3px] border-arcade-ink bg-white px-5 font-semibold text-arcade-ink shadow-[0_4px_0_#1B1F33] transition-transform hover:-translate-y-0.5"
      >
        Classic site
      </button>
    </div>
  );
};

export default Gallery;
