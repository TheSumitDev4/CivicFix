import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f7fa] px-4">
      <div className="card-surface p-10 max-w-md w-full text-center">
        <p className="text-5xl font-extrabold text-forest-800">404</p>
        <h1 className="text-xl font-bold text-slate-900 mt-3">Page Not Found</h1>
        <p className="text-sm text-slate-500 mt-1.5">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800"
        >
          <Home className="w-4 h-4" />
          Return to CivicFix
        </Link>
      </div>
    </div>
  );
}
