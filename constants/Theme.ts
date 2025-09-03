export const Theme = {
  colors: {
    // Nova paleta principal baseada em #803117
    primary: '#803117', // Marrom principal
    primaryDark: '#5D2410', // Marrom escuro
    primaryLight: '#A3421E', // Marrom claro
    primaryMuted: '#F5EDE8', // Marrom muito claro
    
    // Cores secundárias da paleta
    secondary: '#DEB05B', // Dourado (DEB05B)
    secondaryLight: '#E8C474', // Dourado claro
    secondaryMuted: '#FAF7F0', // Dourado muito claro
    
    // Cores de apoio da paleta
    accent: '#B482A9', // Roxo claro (B482A9)
    accentLight: '#C598BA', // Roxo mais claro
    accentMuted: '#F7F2F6', // Roxo muito claro
    
    // Cor complementar
    tertiary: '#A03D9F', // Roxo vibrante (A03D9F)
    tertiaryLight: '#B855B7', // Roxo vibrante claro
    tertiaryMuted: '#F6F0F6', // Roxo vibrante muito claro
    
    // Cor neutra da paleta
    neutral: '#EEEDE3', // Bege neutro (EEEDE3)
    neutralLight: '#F4F3EB', // Bege claro
    neutralMuted:'rgb(182, 182, 182)', // Bege muito claro
    
    // Cores de fundo
    background: '#FFFFFF',
    backgroundSecondary: '#FEFEFE',
    backgroundTertiary: '#FAFAF8',
    backgroundDark: '#1A1A1A',
    
    // Cores de texto
    text: '#2C1810', // Baseado no marrom principal
    textSecondary: '#6B4423', // Marrom médio
    textTertiary: '#9B7B5A', // Marrom claro
    textLight: '#FFFFFF',
    textMuted: '#B8A08A',
    
    // Cores de status modernas (mantendo boas práticas de UX)
    success: '#059669', // Verde moderno
    successLight: '#D1FAE5',
    warning: '#D97706', // Laranja que combina com a paleta
    warningLight: '#FED7AA',
    error: '#DC2626', // Vermelho moderno
    errorLight: '#FEE2E2',
    info: '#2563EB', // Azul moderno
    infoLight: '#DBEAFE',
    
    // Cores de borda
    border: '#E5DDD5', // Baseado na paleta neutra
    borderLight: '#F0EAE3',
    borderDark: '#D1C4B8',
    
    // Cores de sombra
    shadow: 'rgba(128, 49, 23, 0.1)', // Baseado na cor principal
    shadowDark: 'rgba(128, 49, 23, 0.2)',
    
    // Cores de overlay
    overlay: 'rgba(44, 24, 16, 0.5)', // Baseado na cor de texto
    overlayLight: 'rgba(44, 24, 16, 0.3)',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  
  borderRadius: {
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 20,
    round: 50,
  },
  
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: '700' as const,
      lineHeight: 40,
    },
    h2: {
      fontSize: 28,
      fontWeight: '700' as const,
      lineHeight: 36,
    },
    h3: {
      fontSize: 24,
      fontWeight: '600' as const,
      lineHeight: 32,
    },
    h4: {
      fontSize: 20,
      fontWeight: '600' as const,
      lineHeight: 28,
    },
    h5: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 24,
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
      lineHeight: 24,
    },
    bodySmall: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 20,
    },
    caption: {
      fontSize: 12,
      fontWeight: '400' as const,
      lineHeight: 16,
    },
    button: {
      fontSize: 16,
      fontWeight: '600' as const,
      lineHeight: 20,
    },
    buttonSmall: {
      fontSize: 14,
      fontWeight: '600' as const,
      lineHeight: 18,
    },
  },
  
  shadows: {
    none: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 6,
    },
    xl: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 10,
    },
  },
  
  // Configurações de animação
  animation: {
    fast: 150,
    normal: 250,
    slow: 350,
  },
  
  // Configurações de layout
  layout: {
    headerHeight: 60,
    tabBarHeight: 60,
    fabSize: 56,
    buttonHeight: 48,
    buttonHeightSmall: 36,
    buttonHeightLarge: 56,
  },
};