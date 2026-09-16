import { Sidebar } from '../../components/layout/sidebar';
import { AuthGuard } from '../../features/auth/auth-guard';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex h-full w-full overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-hidden h-full">
          {children}
        </div>
      </div>
    </AuthGuard>
  );
}