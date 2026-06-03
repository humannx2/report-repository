import { Route, Routes, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ReportsListPage from "./pages/ReportsListPage";
import UploadPage from "./pages/UploadPage";
import ReportDetailPage from "./pages/ReportDetailPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ReportsListPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/reports/:id" element={<ReportDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
