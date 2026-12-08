import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json" with { type: "json" };

const resources = {
	en: {
		translation: en,
	},
};

const i18nReady = i18n.use(initReactI18next).init({
	resources,
	lng: "en",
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
