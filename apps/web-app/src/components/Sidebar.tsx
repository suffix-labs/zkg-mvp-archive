import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export const Sidebar: React.FC = () => {
  const { logout, user } = useAuth();

  const handleLogout = () => {
    logout();
  };

  // Check if user is admin (simple email check for now)
  const isAdmin = user?.email === "admin@zkgenomics.com" || 
                  user?.email === "support@zkgenomics.com";

  const baseNavItems = [
    { path: "/dashboard", label: "Home" },
    { path: "/query", label: "Query Dashboard" },
    { path: "/become-provider", label: "Provider Dashboard" },
  ];

  const navItems = isAdmin 
    ? [...baseNavItems, { path: "/admin", label: "Admin Dashboard" }]
    : baseNavItems;

  return (
    <div className="fixed left-0 top-16 h-full bg-gray-100 shadow-lg w-32 z-40">
      <div className="pt-8">
        <nav className="flex flex-col space-y-4">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `text-gray-700 hover:text-gray-900 px-4 py-2 text-sm ${
                  isActive ? "bg-gray-200 font-medium" : ""
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <button
            onClick={handleLogout}
            className="text-gray-700 hover:text-gray-900 px-4 py-2 text-sm text-left"
          >
            Log out
          </button>
        </nav>
      </div>
    </div>
  );
};
