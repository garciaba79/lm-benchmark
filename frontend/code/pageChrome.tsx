import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";

interface PageChromeValue {
	crumbLabel: string | null;
	setCrumbLabel: (label: string | null) => void;
	crumbTrail: string[];
	setCrumbTrail: (labels: string[]) => void;
}

const PageChromeContext = createContext<PageChromeValue | null>(null);

export const PageChromeProvider = ({ children }: { children: ReactNode }) => {
	const [crumbLabel, setCrumbLabel] = useState<string | null>(null);
	const [crumbTrail, setCrumbTrail] = useState<string[]>([]);
	const value = useMemo(
		() => ({ crumbLabel, setCrumbLabel, crumbTrail, setCrumbTrail }),
		[crumbLabel, crumbTrail],
	);

	return (
		<PageChromeContext.Provider value={value}>
			{children}
		</PageChromeContext.Provider>
	);
};

export const usePageChrome = (): PageChromeValue => {
	const value = useContext(PageChromeContext);
	if (!value) {
		throw new Error("Page chrome is only available inside the shell.");
	}
	return value;
};
