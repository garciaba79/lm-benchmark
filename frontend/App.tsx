import { Navigate, Route, Routes } from "react-router-dom";
import { stubPaths } from "./code/shellRoutes.ts";
import { Shell } from "./components/Shell.tsx";
import { BenchmarkFrame } from "./pages/benchmark/BenchmarkFrame.tsx";
import { InferencePage } from "./pages/inference/InferencePage.tsx";
import { ModelDetailPage } from "./pages/models/ModelDetailPage.tsx";
import { ModelsPage } from "./pages/models/ModelsPage.tsx";
import { UpdateModelsPage } from "./pages/models/UpdateModelsPage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
import { StubPage } from "./pages/StubPage.tsx";
import { ScenarioDetailPage } from "./pages/scenarios/ScenarioDetailPage.tsx";
import { ScenarioEditPage } from "./pages/scenarios/ScenarioEditPage.tsx";
import { ScenariosPage } from "./pages/scenarios/ScenariosPage.tsx";

const App = () => {
	return (
		<Routes>
			<Route path="/" element={<Navigate to="/models" replace />} />
			<Route element={<Shell />}>
				{stubPaths.map((path) => (
					<Route key={path} path={path} element={<StubPage />} />
				))}
				<Route path="/scenarios" element={<ScenariosPage />} />
				<Route path="/scenarios/:id/edit" element={<ScenarioEditPage />} />
				<Route path="/scenarios/:id" element={<ScenarioDetailPage />} />
				<Route path="/benchmark" element={<BenchmarkFrame />}>
					<Route path="scenarios/:id/edit" element={<ScenarioEditPage />} />
					<Route path="scenarios/:id" element={<ScenarioDetailPage />} />
					<Route path="models/:id" element={<ModelDetailPage />} />
				</Route>
				<Route path="/models" element={<ModelsPage />} />
				<Route path="/models/:id" element={<ModelDetailPage />} />
				<Route path="/inference" element={<InferencePage />} />
				<Route path="/update-models" element={<UpdateModelsPage />} />
				<Route path="/settings" element={<SettingsPage />} />
			</Route>
		</Routes>
	);
};

export default App;
