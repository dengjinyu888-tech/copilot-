import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Visits from './pages/Visits.jsx';
import VisitDetail from './pages/VisitDetail.jsx';
import Brief from './pages/Brief.jsx';
import Products from './pages/Products.jsx';
import Contacts from './pages/Contacts.jsx';
import Insights from './pages/Insights.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/visits" element={<Visits />} />
          <Route path="/visits/:id" element={<VisitDetail />} />
          <Route path="/visits/:id/brief" element={<Brief />} />
          <Route path="/products" element={<Products />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/insights" element={<Insights />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
