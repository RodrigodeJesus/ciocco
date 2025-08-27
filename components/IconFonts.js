import * as Font from 'expo-font';
import { FontAwesome, Ionicons, MaterialIcons, Entypo, MaterialCommunityIcons, AntDesign } from '@expo/vector-icons';

export async function loadIconFonts() {
  await Font.loadAsync({
    // Carrega as fontes dos ícones
    ...Ionicons.font,
    ...FontAwesome.font,
    ...MaterialIcons.font,
    ...Entypo.font,
    ...MaterialCommunityIcons.font,
    ...AntDesign.font,
  });
}