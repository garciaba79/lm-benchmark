import {
	createBrowserRouter,
	Navigate,
	RouterProvider,
	useParams,
} from "react-router-dom";
import { Shell } from "./components/Shell.tsx";
import { BenchmarkFrame } from "./views/benchmark/BenchmarkFrame.tsx";
import { EvaluateFrame } from "./views/evaluate/EvaluateFrame.tsx";
import { ConversationPage } from "./views/evaluations/ConversationPage.tsx";
import { EvaluationsListPage } from "./views/evaluations/EvaluationsListPage.tsx";
import { EvaluationsPage } from "./views/evaluations/EvaluationsPage.tsx";
import { InferencePage } from "./views/inference/InferencePage.tsx";
import { ModelDetailPage } from "./views/models/ModelDetailPage.tsx";
import { ModelsPage } from "./views/models/ModelsPage.tsx";
import { UpdateModelsPage } from "./views/models/UpdateModelsPage.tsx";
import { ResultsPage } from "./views/results/ResultsPage.tsx";
import { SettingsPage } from "./views/SettingsPage.tsx";
import { ScenarioPromptEditPage } from "./views/scenarioPrompt/ScenarioPromptEditPage.tsx";
import { ScenarioPromptPage } from "./views/scenarioPrompt/ScenarioPromptPage.tsx";
import { ScenarioDetailPage } from "./views/scenarios/ScenarioDetailPage.tsx";
import { ScenarioEditPage } from "./views/scenarios/ScenarioEditPage.tsx";
import { ScenariosPage } from "./views/scenarios/ScenariosPage.tsx";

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
			{ path: "evaluations", element: <EvaluationsListPage /> },
			{
				path: "evaluations/:scenarioId/:provider/:model/conversation",
				element: <ConversationPage />,
			},
			{
				path: "evaluations/:scenarioId/:provider/:model",
				element: <EvaluationsPage />,
			},
			{ path: "results", element: <ResultsPage /> },
			{
				path: "results/scenarios/:scenarioId/models/:modelId",
				element: <ResultsPage />,
			},
			{ path: "models", element: <ModelsPage /> },
			{ path: "models/:id", element: <ModelDetailPage /> },
			{ path: "inference-settings", element: <InferencePage /> },
			{ path: "scenario-prompt", element: <ScenarioPromptPage /> },
			{ path: "scenario-prompt/edit", element: <ScenarioPromptEditPage /> },
			{ path: "update-models", element: <UpdateModelsPage /> },
			{ path: "settings", element: <SettingsPage /> },
		],
	},
]);

const App = () => {
	return <RouterProvider router={router} />;
};

export default App;
