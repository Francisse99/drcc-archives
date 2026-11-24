import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import PermissionRoute from './PermissionRoute';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import ArchivesPage from '../pages/ArchivesPage';
import ArchiveDetailPage from '../pages/ArchiveDetailPage';
import ArchiveFormPage from '../pages/ArchiveFormPage';
import CategoriesPage from '../pages/CategoriesPage';
import SupportsPage from '../pages/SupportsPage';
import MotsClesPage from '../pages/MotsClesPage';
import UtilisateursPage from '../pages/UtilisateursPage';
import ArchivesSupprimeesPage from '../pages/ArchivesSupprimeesPage';
import NotFoundPage from '../pages/NotFoundPage';

export const AppRouter = () => {
  return (
    <Routes>
      {/* Route publique */}
      <Route path="/login" element={<LoginPage />} />

      {/* Routes protégées sous le Layout global */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Module Archives (protégé par permissions granulaires V2) */}
          <Route element={<PermissionRoute permission="archive.read" />}>
            <Route path="/archives" element={<ArchivesPage />} />
            <Route path="/archives/:id" element={<ArchiveDetailPage />} />
          </Route>
          <Route element={<PermissionRoute permission="archive.create" />}>
            <Route path="/archives/nouveau" element={<ArchiveFormPage />} />
          </Route>
          <Route element={<PermissionRoute permission="archive.update" />}>
            <Route path="/archives/:id/modifier" element={<ArchiveFormPage />} />
          </Route>

          {/* Référentiels (Phase E) */}
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/supports" element={<SupportsPage />} />
          <Route path="/mots-cles" element={<MotsClesPage />} />

          {/* Section réservée à l'ADMINISTRATION (Phase F) */}
          <Route element={<AdminRoute />}>
            <Route path="/admin/utilisateurs" element={<UtilisateursPage />} />
            <Route path="/archives/supprimees" element={<ArchivesSupprimeesPage />} />
          </Route>

          {/* Page 404 dans le layout */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      {/* Redirection racine */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRouter;
