import { useLayoutEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Gallery from "./pages/Gallery";
import Classic from "./pages/Classic";
import NotFound from "./pages/NotFound";

/** Each page opens at its top (the browser would otherwise keep the previous page's scroll). */
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<Gallery />} />
      <Route path="/classic" element={<Classic />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
);

export default App;
