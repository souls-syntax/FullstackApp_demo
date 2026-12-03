import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ExamProvider } from './context/ExamContext';
import AppRoutes from './routes/AppRoutes';

function DataErrorBanner() {
  const { dataError } = useAuth();
  if (!dataError) return null;
  return (
    <div className="fixed top-0 left-0 right-0 z-9999 bg-danger text-white text-center text-[13px] px-4 py-2 font-[inherit]">
      Couldn't load live data from the TestNexus server ({dataError}) — showing sample content instead.
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ExamProvider>
        <DataErrorBanner />
        <AppRoutes />
      </ExamProvider>
    </AuthProvider>
  );
}
