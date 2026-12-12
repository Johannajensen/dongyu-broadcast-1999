import React from 'react';
import { BureauProvider, useBureau } from './context/BureauContext';
import BureauHeader from './components/BureauHeader';
import BureauFooter from './components/BureauFooter';
import PortalHome from './components/PortalHome';
import CrtMonitorConsole from './components/CrtMonitorConsole';
import CipherWorkbench from './components/CipherWorkbench';
import ArchiveVault from './components/ArchiveVault';
import SafetyAssessment from './components/SafetyAssessment';
import StaffPortal from './components/StaffPortal';
import HauntedSystemOverlay from './components/HauntedSystemOverlay';
import CrisisHudAndPeephole from './components/CrisisHudAndPeephole';
import DialupGate from './components/DialupGate';

const BureauShell: React.FC = () => {
  const { activeTab, contaminationLevel, discoveries } = useBureau();

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0f12] text-slate-200 relative">
      <DialupGate />
      {/* Subtle emergency red edge vignette during blackout or high contamination */}
      {(contaminationLevel >= 2 || (discoveries.blackoutMode && !discoveries.towerShutdown)) && (
        <div
          className="fixed inset-0 pointer-events-none z-30"
          style={{
            boxShadow:
              discoveries.blackoutMode && !discoveries.towerShutdown
                ? 'inset 0 0 130px rgba(153, 27, 27, 0.42)'
                : 'inset 0 0 90px rgba(127, 29, 29, 0.25)',
          }}
        />
      )}

      <HauntedSystemOverlay />
      <BureauHeader />

      {/* Outer Heavy Industrial Brushed-Steel Rack Frame */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-2 sm:px-4 py-3 relative z-10">
        <div className="rack-chassis border border-[#343e47] rounded-xs overflow-hidden">
          <div className="p-2.5 sm:p-4">
            {activeTab === 'home' && <PortalHome />}
            {activeTab === 'monitor' && <CrtMonitorConsole />}
            {activeTab === 'cipher' && <CipherWorkbench />}
            {activeTab === 'vault' && <ArchiveVault />}
            {activeTab === 'safety' && <SafetyAssessment />}
            {activeTab === 'staff' && <StaffPortal />}
          </div>

          {/* Integrated Bottom Hardware Status & Crisis Strip */}
          <CrisisHudAndPeephole />
        </div>
      </main>

      <BureauFooter />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BureauProvider>
      <BureauShell />
    </BureauProvider>
  );
};

export default App;
