import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json" with { type: "json" };

const resources = {
	en: {
		translation: en,
	},
};

const languageStorageKey = "lm-benchmark.language";

const readLanguage = (): string => {
	if (typeof localStorage === "undefined") {
		return "en";
	}
	try {
		const stored = localStorage.getItem(languageStorageKey);
		if (stored === "en") {
			return stored;
		}
	} catch {
		return "en";
	}
	return "en";
};

export const storeLanguage = (value: string): void => {
	if (value !== "en") {
		return;
	}
	if (typeof localStorage === "undefined") {
		return;
	}
	try {
		localStorage.setItem(languageStorageKey, value);
	} catch {
		return;
	}
};

const i18nReady = i18n.use(initReactI18next).init({
	resources,
	lng: readLanguage(),
	fallbackLng: "en",
	supportedLngs: ["en"],
	interpolation: {
		escapeValue: false,
	},
	react: {
		useSuspense: false,
	},
});

export { i18n, i18nReady };
