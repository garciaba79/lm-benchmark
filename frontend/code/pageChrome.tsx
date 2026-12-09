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
}

const PageChromeContext = createContext<PageChromeValue | null>(null);

export const PageChromeProvider = ({ children }: { children: ReactNode }) => {
	const [crumbLabel, setCrumbLabel] = useState<string | null>(null);
	const value = useMemo(
		() => ({ crumbLabel, setCrumbLabel }),
		[crumbLabel],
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
