import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportConsoleError } from "../code/consoleReport.ts";

type Props = {
	children: ReactNode;
	fallback: ReactNode;
};

type State = {
	failed: boolean;
};

export class AppErrorBoundary extends Component<Props, State> {
	state: State = { failed: false };

	static getDerivedStateFromError(): State {
		return { failed: true };
	}

	componentDidCatch(error: Error, info: ErrorInfo): void {
		reportConsoleError(error, info.componentStack ?? undefined);
	}

	render(): ReactNode {
		if (this.state.failed) {
			return this.props.fallback;
		}
		return this.props.children;
	}
}
