import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AppStateProvider } from './context/AppStateContext';
import { ThemeProvider } from './context/ThemeContext';
import TenantLoginPage from './pages/auth/TenantLoginPage';
import DpdpConsentOnboardingPage from './pages/auth/DpdpConsentOnboardingPage';
import SkillGraphProfilePage from './pages/student/SkillGraphProfilePage';
import EvidenceMutationVivaPage from './pages/student/EvidenceMutationVivaPage';
import MockDriveArenaPage from './pages/student/MockDriveArenaPage';
import LearningPathCompaniesPage from './pages/student/LearningPathCompaniesPage';
import StudentDrivesPrivacyPage from './pages/student/StudentDrivesPrivacyPage';
import CohortHeatmapAnalyticsPage from './pages/tpo/CohortHeatmapAnalyticsPage';
import ApprovalAuditLedgerPage from './pages/tpo/ApprovalAuditLedgerPage';
import FairnessRuleSimulatorPage from './pages/tpo/FairnessRuleSimulatorPage';
import DriveOrchestratorPage from './pages/tpo/DriveOrchestratorPage';
import NaacNirfExportPage from './pages/tpo/NaacNirfExportPage';
import VerifiedTalentSearchPage from './pages/recruiter/VerifiedTalentSearchPage';
import ShortlistOfferTrackerPage from './pages/recruiter/ShortlistOfferTrackerPage';

export default function App() {
  return (
    <ThemeProvider>
      <AppStateProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<TenantLoginPage />} />
            <Route path="/onboarding" element={<DpdpConsentOnboardingPage />} />

            <Route element={<AppShell />}>
              <Route path="/student/skills" element={<SkillGraphProfilePage />} />
              <Route path="/student/evidence" element={<EvidenceMutationVivaPage />} />
              <Route path="/student/drive" element={<MockDriveArenaPage />} />
              <Route path="/student/learning" element={<LearningPathCompaniesPage />} />
              <Route path="/student/privacy" element={<StudentDrivesPrivacyPage />} />

              <Route path="/tpo/cohort" element={<CohortHeatmapAnalyticsPage />} />
              <Route path="/tpo/audit" element={<ApprovalAuditLedgerPage />} />
              <Route path="/tpo/fairness" element={<FairnessRuleSimulatorPage />} />
              <Route path="/tpo/orchestrator" element={<DriveOrchestratorPage />} />
              <Route path="/tpo/naac" element={<NaacNirfExportPage />} />

              <Route path="/recruiter/search" element={<VerifiedTalentSearchPage />} />
              <Route path="/recruiter/pipeline" element={<ShortlistOfferTrackerPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </ThemeProvider>
  );
}
