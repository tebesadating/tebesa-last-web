import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import GuidePage from "./pages/GuidePage";
import { GUIDES } from "./guideData";
import Home from "./pages/Home";
import { AddisAbaba, EthiopianDating, MeetSingles } from "./pages/Guides";
import { About, Auth, Help, HowItWorks, NotFound, Plus, Privacy, Safety, Terms } from "./pages/Inner";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route path="plus" element={<Plus />} />
        <Route path="ethiopian-dating" element={<EthiopianDating />} />
        <Route path="meet-ethiopian-singles" element={<MeetSingles />} />
        <Route path="dating-in-addis-ababa" element={<AddisAbaba />} />
        {GUIDES.map((g) => <Route key={g.slug} path={g.slug} element={<GuidePage slug={g.slug} />} />)}
        <Route path="safety-and-privacy" element={<Safety />} />
        <Route path="about-us" element={<About />} />
        <Route path="safety" element={<Navigate to="/safety-and-privacy/" replace />} />
        <Route path="about" element={<Navigate to="/about-us/" replace />} />
        <Route path="join" element={<Auth mode="join" />} />
        <Route path="login" element={<Auth mode="login" />} />
        <Route path="help" element={<Help />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
