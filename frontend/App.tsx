import { Navigate, Route, Routes } from "react-router-dom";
import { stubPaths } from "./code/shellRoutes.ts";
import { Shell } from "./components/Shell.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
import { StubPage } from "./pages/StubPage.tsx";

const App = () => {
	return (
		<Routes>
			<Route path="/" element={<Navigate to="/models" replace />} />
			<Route element={<Shell />}>
				{stubPaths.map((path) => (
					<Route key={path} path={path} element={<StubPage />} />
				))}
				<Route path="/settings" element={<SettingsPage />} />
			</Route>
		</Routes>
	);
};

export default App;
