import { createTheme } from '@mui/material/styles'
import { BRAND_COLOR, BRAND_COLOR_DARK, BRAND_COLOR_LIGHT, BRAND_ACCENT } from '../constants'

const typography = {
  fontFamily: '"Manrope", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  h1: { fontWeight: 800, letterSpacing: '-0.045em' },
  h2: { fontWeight: 800, letterSpacing: '-0.04em' },
  h3: { fontWeight: 800, letterSpacing: '-0.035em' },
  h4: { fontWeight: 800, letterSpacing: '-0.03em' },
  h5: { fontWeight: 800, letterSpacing: '-0.02em' },
  h6: { fontWeight: 800, letterSpacing: '-0.02em' },
  subtitle1: { fontWeight: 700 },
  subtitle2: { fontWeight: 700 },
  button: { fontWeight: 700, letterSpacing: 0 },
}

const componentOverrides = {
  MuiCssBaseline: {
    styleOverrides: {
      body: {
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
      },
    },
  },
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      root: {
        textTransform: 'none',
        borderRadius: 12,
        fontWeight: 700,
        paddingInline: 18,
      },
      contained: {
        boxShadow: '0 10px 24px -14px rgba(14, 124, 90, 0.85)',
        '&:hover': { boxShadow: '0 16px 30px -14px rgba(14, 124, 90, 0.9)' },
      },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: { backgroundImage: 'none' },
      rounded: { borderRadius: 18 },
    },
  },
  MuiCard: {
    styleOverrides: { root: { borderRadius: 20 } },
  },
  MuiTextField: {
    defaultProps: { variant: 'outlined' },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: { borderRadius: 14 },
    },
  },
  MuiChip: {
    styleOverrides: { root: { borderRadius: 10, fontWeight: 700 } },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: { borderRadius: 10, fontSize: 12, fontWeight: 600, padding: '7px 10px' },
    },
  },
  MuiDialog: {
    styleOverrides: { paper: { borderRadius: 22 } },
  },
  MuiMenu: {
    styleOverrides: { paper: { borderRadius: 14, border: '1px solid rgba(15, 118, 110, 0.10)' } },
  },
  MuiListItemButton: {
    styleOverrides: { root: { borderRadius: 12 } },
  },
}

export const lightTheme = createTheme({
  shape: { borderRadius: 14 },
  typography,
  palette: {
    mode: 'light',
    primary: { main: BRAND_COLOR, dark: BRAND_COLOR_DARK, light: BRAND_COLOR_LIGHT, contrastText: '#fff' },
    secondary: { main: BRAND_ACCENT, contrastText: '#04241b' },
    success: { main: '#12B886' },
    info: { main: '#0EA5E9' },
    background: { default: '#F4FBF8', paper: '#FFFFFF' },
    divider: 'rgba(6, 78, 59, 0.10)',
    text: { primary: '#0F2E27', secondary: '#5A746D' },
    action: {
      hover: 'rgba(18, 184, 134, 0.08)',
      selected: 'rgba(18, 184, 134, 0.14)',
    },
    chatBubble: {
      outgoing: '#0E7C5A',
      outgoingGradient: 'linear-gradient(135deg, #0E7C5A 0%, #0B6B4F 100%)',
      outgoingText: '#ffffff',
      incoming: '#FFFFFF',
      incomingText: '#0F2E27',
    },
  },
  components: componentOverrides,
})

export const darkTheme = createTheme({
  shape: { borderRadius: 14 },
  typography,
  palette: {
    mode: 'dark',
    primary: { main: BRAND_COLOR_LIGHT, dark: BRAND_COLOR, light: '#5EEAD4', contrastText: '#04241b' },
    secondary: { main: BRAND_ACCENT, contrastText: '#04241b' },
    success: { main: '#34D399' },
    background: { default: '#06130F', paper: '#0B211A' },
    divider: 'rgba(167, 243, 208, 0.12)',
    text: { primary: '#E7FBF4', secondary: '#9DC4B9' },
    action: {
      hover: 'rgba(52, 211, 153, 0.08)',
      selected: 'rgba(52, 211, 153, 0.16)',
    },
    chatBubble: {
      outgoing: '#0C6B51',
      outgoingGradient: 'linear-gradient(135deg, #0C6B51 0%, #064E3B 100%)',
      outgoingText: '#ffffff',
      incoming: '#102A22',
      incomingText: '#E7FBF4',
    },
  },
  components: componentOverrides,
})
