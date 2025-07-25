import type { ReactNode } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  children: ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Sidebar />
      <main className="fixed left-32 right-0 top-16 h-full overflow-y-auto">
        <div className="min-h-full pb-20">
          {children}
        </div>
      </main>
    </div>
  );
}; 