import {
  cunninghamConfig,
  getUIKitThemesFromGlobals,
  whiteLabelGlobals,
} from "@gouvfr-lasuite/ui-kit";

// Same brand palette as the other Mosa apps (Mosa blue #0443F2 at brand-550).
const mosaThemes = getUIKitThemesFromGlobals(whiteLabelGlobals, {
  overrides: {
    globals: {
      colors: {
        "logo-1-light": "#0443F2",
        "logo-2-light": "#0443F2",
        "logo-1-dark": "#8FA9FF",
        "logo-2-dark": "#8FA9FF",
        "brand-050": "#E7EDFE",
        "brand-100": "#CFDCFD",
        "brand-150": "#B7CAFC",
        "brand-200": "#9FB9FB",
        "brand-250": "#87A7FA",
        "brand-300": "#6F96F9",
        "brand-350": "#5784F8",
        "brand-400": "#3F73F7",
        "brand-450": "#2761F6",
        "brand-500": "#0F50F5",
        "brand-550": "#0443F2",
        "brand-600": "#033BD9",
        "brand-650": "#0334C0",
        "brand-700": "#022CA7",
        "brand-750": "#02258E",
        "brand-800": "#011D75",
        "brand-850": "#01165C",
        "brand-900": "#010E43",
        "brand-950": "#00072A",
      },
    },
  },
});

export default {
  ...cunninghamConfig,
  themes: {
    ...cunninghamConfig.themes,
    default: mosaThemes.light,
    dark: mosaThemes.dark,
  },
};
