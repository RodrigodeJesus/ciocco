/**
 * Cores do app baseadas na paleta Cioccoletti atualizada (#803117)
 * Paleta sofisticada com tons terrosos e complementares
 */

const tintColorLight = '#803117'; // Marrom principal
const tintColorDark = '#DEB05B'; // Dourado

export const Colors = {
  light: {
    text: '#2C1810', // Marrom escuro para texto
    background: '#FFFFFF',
    tint: tintColorLight,
    icon: '#6B4423', // Marrom médio para ícones
    tabIconDefault: '#9B7B5A', // Marrom claro para ícones inativos
    tabIconSelected: tintColorLight, // Marrom principal para ícones ativos
  },
  dark: {
    text: '#F5EDE8', // Marrom muito claro para texto no dark mode
    background: '#1A1A1A',
    tint: tintColorDark,
    icon: '#DEB05B', // Dourado para ícones no dark mode
    tabIconDefault: '#B8A08A', // Tom neutro para ícones inativos
    tabIconSelected: tintColorDark, // Dourado para ícones ativos
  },
};
