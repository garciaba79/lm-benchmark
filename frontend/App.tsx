import {
	createBrowserRouter,
	Navigate,
	RouterProvider,
	useParams,
} from "react-router-dom";
import { stubPaths } from "./code/shellRoutes.ts";
import { Shell } from "./components/Shell.tsx";
import { BenchmarkFrame } from "./pages/benchmark/BenchmarkFrame.tsx";
import { EvaluateFrame } from "./pages/evaluate/EvaluateFrame.tsx";
import { ConversationPage } from "./pages/evaluations/ConversationPage.tsx";
import { EvaluationsPage } from "./pages/evaluations/EvaluationsPage.tsx";
import { InferencePage } from "./pages/inference/InferencePage.tsx";
import { ModelDetailPage } from "./pages/models/ModelDetailPage.tsx";
import { ModelsPage } from "./pages/models/ModelsPage.tsx";
import { UpdateModelsPage } from "./pages/models/UpdateModelsPage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
import { StubPage } from "./pages/StubPage.tsx";
import { ScenarioDetailPage } from "./pages/scenarios/ScenarioDetailPage.tsx";
import { ScenarioEditPage } from "./pages/scenarios/ScenarioEditPage.tsx";
import { ScenariosPage } from "./pages/scenarios/ScenariosPage.tsx";

const childPath = (path: string): string => {
	if (path.startsWith("/")) {
		return path.slice(1);
	}
	return path;
};

const ModelRouteRedirect = () => {
	const { id } = useParams();
	const target = `/models/${encodeURIComponent(id ?? "")}`;
	return <Navigate to={target} replace />;
};

const ScenarioRouteRedirect = () => {
	const { id } = useParams();
	const target = `/scenarios/${encodeURIComponent(id ?? "")}`;
	return <Navigate to={target} replace />;
};

const ScenarioEditRouteRedirect = () => {
	const { id } = useParams();
	const target = `/scenarios/${encodeURIComponent(id ?? "")}/edit`;
	return <Navigate to={target} replace />;
};

const router = createBrowserRouter([
	{ path: "/", element: <Navigate to="/models" replace /> },
	{
		element: <Shell />,
		children: [
			...stubPaths.map((path) => ({
				path: childPath(path),
				element: <StubPage />,
			})),
			{ path: "scenarios", element: <ScenariosPage /> },
			{ path: "scenarios/add", element: <ScenarioEditPage /> },
			{ path: "scenarios/:id/edit", element: <ScenarioEditPage /> },
			{ path: "scenarios/:id", element: <ScenarioDetailPage /> },
			{ path: "benchmark", element: <BenchmarkFrame /> },
			{ path: "benchmark/models/:id", element: <ModelRouteRedirect /> },
			{
				path: "benchmark/scenarios/:id/edit",
				element: <ScenarioEditRouteRedirect />,
			},
			{
				path: "benchmark/scenarios/:id",
				element: <ScenarioRouteRedirect />,
			},
			{ path: "evaluate", element: <EvaluateFrame /> },
			{ path: "evaluate/models/:id", element: <ModelRouteRedirect /> },
			{
				path: "evaluate/scenarios/:id/edit",
				element: <ScenarioEditRouteRedirect />,
			},
			{
				path: "evaluate/scenarios/:id",
				element: <ScenarioRouteRedirect />,
			},
			{ path: "evaluations", element: <EvaluationsPage /> },
			{
				path: "evaluations/:scenarioId/:provider/:model/conversation",
				element: <ConversationPage />,
			},
			{
				path: "evaluations/:scenarioId/:provider/:model",
				element: <EvaluationsPage />,
			},
			{ path: "models", element: <ModelsPage /> },
			{ path: "models/:id", element: <ModelDetailPage /> },
			{ path: "inference", element: <InferencePage /> },
			{ path: "update-models", element: <UpdateModelsPage /> },
			{ path: "settings", element: <SettingsPage /> },
		],
	},
]);

const App = () => {
	return <RouterProvider router={router} />;
};

export default App;
