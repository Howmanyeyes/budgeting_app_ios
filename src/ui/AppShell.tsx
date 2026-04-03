import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import "./AppShell.css";
import { AppProvider } from "./app/AppProvider";
import { OnboardingGate } from "./app/OnboardingGate";
import { AccountsScreen } from "./screens/AccountsScreen";
import { AccountDetailsScreen } from "./screens/AccountDetailsScreen";
import { CategoriesScreen } from "./screens/CategoriesScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { ExportScreen } from "./screens/ExportScreen";

export default function AppShell() {
  return (
    <AppProvider>
      <div className="app-root">
        <main className="app-main">
          <Routes>
            <Route path="/" element={<CategoriesScreen />} />
            <Route path="/accounts" element={<AccountsScreen />} />
            <Route path="/accounts/:accountId" element={<AccountDetailsScreen />} />
            <Route path="/transactions" element={<Navigate to="/categories" replace />} />
            <Route path="/categories" element={<CategoriesScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="/export" element={<ExportScreen />} />
          </Routes>
        </main>
        <OnboardingGate />
        <nav className="app-nav">
          <NavLink to="/accounts" className="app-nav-item">
            <span>Accounts</span>
          </NavLink>
          <NavLink to="/categories" className="app-nav-item">
            <span>Categories</span>
          </NavLink>
          <NavLink to="/settings" className="app-nav-item">
            <span>Settings</span>
          </NavLink>
          <NavLink to="/export" className="app-nav-item">
            <span>Export</span>
          </NavLink>
        </nav>
      </div>
    </AppProvider>
  );
}

