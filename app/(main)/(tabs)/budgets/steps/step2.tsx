import ClientInfoHeader from '@/components/ClientInfoHeader';
import Header from '@/components/Header';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useQuotation } from '@/contexts/QuotationContext';
import { useToast } from '@/hooks/useToast';
import { BudgetItemDraft, ClientAddress } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Product {
  id: string;
  name: string;
  image_url?: string | null;
  base_price: number;
  type: 'kg' | 'unidade' | 'caixa' | 'pacote';
  category_id?: string | null;
  attributes?: any;
  product_type: 'SIMPLES' | 'COMBO' | 'BUILDER';
  combo_capacity?: number;
}

interface Category {
  id: string;
  name: string;
  measurement_unit?: 'KG' | 'UNIDADE' | 'CAIXA' | 'PACOTE';
}

export default function Step2Screen() {
  const router = useRouter();
  const { toast, showToast } = useToast();
  const {
    quotation,
    addItem,
    nextStep,
    previousStep,
    getItemCount,
  } = useQuotation();

  // Estados para categorias e produtos
  const [categories, setCategories] = useState<Category[]>([]);
  const [productsByCategory, setProductsByCategory] = useState<Record<string, Product[]>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  
  // Estados para produtos selecionados
  const [selectedProducts, setSelectedProducts] = useState<BudgetItemDraft[]>([]);
  
  // Modal states para produtos simples
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [itemQuantity, setItemQuantity] = useState('1');
  const [itemWeight, setItemWeight] = useState('1');
  
  // Estados para combo
  const [comboModalVisible, setComboModalVisible] = useState(false);
  const [comboBoxes, setComboBoxes] = useState('1');
  const [comboSelections, setComboSelections] = useState<Record<string, number>>({});
  const [availableComboProducts, setAvailableComboProducts] = useState<Product[]>([]);

  // Builder states
  const [builderModalVisible, setBuilderModalVisible] = useState(false);
  const [builderGroups, setBuilderGroups] = useState<Array<{ id: string; title: string; selection_limit: number }>>([]);
  const [builderOptions, setBuilderOptions] = useState<Record<string, Array<{ id: string; name: string; extra_cost?: number }>>>({});
  const [builderSelections, setBuilderSelections] = useState<Record<string, string[]>>({});
  // Novo estado para quantidades no builder (similar ao combo)
  const [builderQuantities, setBuilderQuantities] = useState<Record<string, Record<string, number>>>({});
  const [builderProducts, setBuilderProducts] = useState<Product[]>([]);

  // Cart modal state
  const [cartModalVisible, setCartModalVisible] = useState(false);

  // Carregar categorias e produtos
  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      // Carregar categorias
      const { data: cats } = await supabase
        .from('categories')
        .select('id, name, measurement_unit')
        .order('name');
      setCategories((cats as any) || []);

      // Carregar produtos
      let prodsRes: any = await supabase
        .from('products')
        .select('id, name, image_url, attributes, base_price, type, category_id, product_type, combo_capacity, visible_in_budget')
        .eq('visible_in_budget', true)
        .order('name');

      if (prodsRes.error) {
        prodsRes = await supabase
          .from('products')
          .select('id, name, image_url, attributes, base_price, type, category_id, product_type, combo_capacity')
          .order('name');
      }

      const pList = ((prodsRes.data as any) || []) as Product[];
      
      // Separar builders para seção própria
      const builders = pList.filter(p => p.product_type === 'BUILDER');
      setBuilderProducts(builders);
      
      // Produtos regulares
      const regular = pList.filter(p => p.product_type !== 'BUILDER');

      // Agrupar por categoria
      const map: Record<string, Product[]> = {};
      regular.forEach((p: Product) => {
        const key = p.category_id || 'uncategorized';
        if (!map[key]) map[key] = [];
        map[key].push(p);
      });
      
      setProductsByCategory(map);

      // Inicializar produtos selecionados com os itens do orçamento
      if (quotation.items && quotation.items.length > 0) {
        setSelectedProducts(quotation.items);
      }
    } catch (error) {
      console.error('Erro ao carregar catálogo:', error);
      showToast('Erro ao carregar produtos', 'error');
    } finally {
      setLoading(false);
    }
  }, [quotation.items, showToast]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Filtrar produtos com base na busca
  const filteredProductsByCategory = useCallback(() => {
    if (!searchQuery.trim()) return productsByCategory;
    
    const filtered: Record<string, Product[]> = {};
    const query = searchQuery.toLowerCase().trim();
    
    Object.entries(productsByCategory).forEach(([categoryId, products]) => {
      const matchingProducts = products.filter(product => 
        product.name.toLowerCase().includes(query)
      );
      
      if (matchingProducts.length > 0) {
        filtered[categoryId] = matchingProducts;
      }
    });
    
    return filtered;
  }, [productsByCategory, searchQuery]);

  // Abrir modal de acordo com o tipo de produto
  const openAddItem = (product: Product) => {
    setSelectedProduct(product);
    setItemQuantity('1');
    setItemWeight('1');
    
    if (product.product_type === 'COMBO') {
      // Carregar produtos permitidos para este combo
      (async () => {
        try {
          const { data } = await supabase
            .from('combo_allowed_products')
            .select(`
              allowed_product_id,
              products!combo_allowed_products_allowed_product_id_fkey (
                id, name, base_price
              )
            `)
            .eq('combo_product_id', product.id);
          
          if (data) {
            const products = data.map(item => item.products).filter(Boolean);
            setAvailableComboProducts(products as any);
          }
        } catch (error) {
          console.log('Erro ao carregar produtos do combo:', error);
          setAvailableComboProducts([]);
        }
      })();
      
      setComboModalVisible(true);
    } else if (product.product_type === 'BUILDER') {
      // Carregar grupos e opções
      (async () => {
        try {
          const { data: gs } = await supabase
            .from('builder_component_groups')
            .select('id, title, selection_limit')
            .eq('product_id', product.id)
            .order('display_order');
          
          const groups = (gs as any) || [];
          setBuilderGroups(groups);
          
          const groupIds = groups.map((g: any) => g.id);
          if (groupIds.length > 0) {
            const { data: os } = await supabase
              .from('builder_component_options')
              .select('id, name, extra_cost, group_id')
              .in('group_id', groupIds)
              .order('display_order');
            
            const map: Record<string, any[]> = {};
            (os as any || []).forEach((o: any) => {
              if (!map[o.group_id]) map[o.group_id] = [];
              map[o.group_id].push(o);
            });
            
            setBuilderOptions(map);
            
            // Inicializa seleções vazias
            const sel: Record<string, string[]> = {};
            const qty: Record<string, Record<string, number>> = {};
            groupIds.forEach((id: string) => {
              sel[id] = [];
              qty[id] = {};
            });
            setBuilderSelections(sel);
            setBuilderQuantities(qty);
          } else {
            setBuilderOptions({});
            setBuilderSelections({});
          }
          
          setBuilderModalVisible(true);
        } catch (e) {
          console.error('Erro ao carregar componentes do builder:', e);
          setBuilderGroups([]);
          setBuilderOptions({});
          setBuilderSelections({});
          setBuilderModalVisible(true);
        }
      })();
    } else {
      setItemModalVisible(true);
    }
  };

  // Adicionar produto simples ao orçamento
  const handleAddSimpleItem = () => {
    if (!selectedProduct) return;

    const basePrice = Number(selectedProduct.base_price);
    let finalQuantity = 1;
    let totalPrice = basePrice;
    let attributes: any = {};

    if (selectedProduct.type === 'kg') {
      finalQuantity = Number(itemWeight.replace(',', '.')) || 1;
      totalPrice = basePrice * finalQuantity;
      attributes.weight = finalQuantity;
    } else {
      finalQuantity = Number(itemQuantity) || 1;
      totalPrice = basePrice * finalQuantity;
    }

    const item: BudgetItemDraft = {
      product: selectedProduct,
      quantity: finalQuantity,
      unitPrice: basePrice,
      totalPrice,
      attributes,
    };

    addItem(item);
    setSelectedProducts(prev => [...prev, item]);
    setItemModalVisible(false);
    showToast('Produto adicionado!', 'success');
  };

  // Adicionar combo ao orçamento
  const handleAddComboItem = () => {
    if (!selectedProduct) return;
    
    const boxes = Number(comboBoxes) || 1;
    const basePrice = Number(selectedProduct.base_price);
    const totalPrice = basePrice * boxes;
    
    // Criar objeto com seleções de produtos com nomes para exibição no carrinho
    const selectionsWithNames: Record<string, { quantity: number; name: string }> = {};
    Object.entries(comboSelections).forEach(([productId, quantity]) => {
      if (quantity > 0) {
        const product = availableComboProducts.find(p => p.id === productId);
        selectionsWithNames[productId] = {
          quantity,
          name: product?.name || `Produto ${productId.slice(-4)}`
        };
      }
    });
    
    const item: BudgetItemDraft = {
      product: selectedProduct,
      quantity: boxes,
      unitPrice: basePrice,
      totalPrice,
      attributes: {
        measure: 'combo',
        selections: selectionsWithNames,
        combo_capacity: selectedProduct.combo_capacity || 9,
      },
    };
    
    addItem(item);
    setSelectedProducts(prev => [...prev, item]);
    setComboModalVisible(false);
    setComboSelections({});
    setComboBoxes('1');
    showToast('Combo adicionado!', 'success');
  };

  // Adicionar builder ao orçamento
  const handleAddBuilderItem = () => {
    if (!selectedProduct) return;
    
    const basePrice = Number(selectedProduct.base_price);
    const quantity = selectedProduct?.type === 'kg' ? Number(itemWeight) || 1 : Number(itemQuantity) || 1;
    
    // Calcular custo extra das opções selecionadas com quantidades
    let extraCost = 0;
    Object.entries(builderQuantities).forEach(([groupId, optionQuantities]) => {
      Object.entries(optionQuantities).forEach(([optionId, qty]) => {
        if (qty > 0) {
          const option = builderOptions[groupId]?.find(o => o.id === optionId);
          if (option && option.extra_cost) {
            extraCost += Number(option.extra_cost) * qty; // Multiplicar pela quantidade
          }
        }
      });
    });
    
    // Criar seleção detalhada com quantidades para exibição no carrinho
    const selectionDetailed = builderGroups.map(g => {
      const quantities = builderQuantities[g.id] || {};
      const options = Object.entries(quantities)
        .filter(([_, qty]) => qty > 0)
        .map(([optionId, qty]) => {
          const found = (builderOptions[g.id] || []).find(o => o.id === optionId);
          return { 
            id: optionId, 
            name: found?.name || 'Opção desconhecida',
            extra_cost: found?.extra_cost || 0,
            quantity: qty
          };
        });
      
      return {
        group_id: g.id,
        title: g.title,
        selection_limit: g.selection_limit,
        options: options
      };
    }).filter(group => group.options.length > 0); // Só incluir grupos com opções selecionadas
    
    const unitPrice = basePrice + extraCost;
    const totalPrice = unitPrice * quantity;
    
    const item: BudgetItemDraft = {
      product: selectedProduct,
      quantity,
      unitPrice,
      totalPrice,
      attributes: {
        measure: selectedProduct.type,
        selections: selectionDetailed,
        extraCost,
        ...(selectedProduct.type === 'kg' && { weight: quantity })
      },
    };
    
    addItem(item);
    setSelectedProducts(prev => [...prev, item]);
    setBuilderModalVisible(false);
    setBuilderSelections({});
    setBuilderQuantities({}); // Limpar quantidades também
    showToast('Produto personalizado adicionado!', 'success');
  };

  // Gerenciar quantidades de opções do builder (nova abordagem)
  const updateBuilderQuantity = (groupId: string, optionId: string, increment: number) => {
    const group = builderGroups.find(g => g.id === groupId);
    if (!group) return;
    
    setBuilderQuantities(prev => {
      const groupQuantities = prev[groupId] || {};
      const currentQty = groupQuantities[optionId] || 0;
      
      // Calcular total atual do grupo
      const currentTotal = Object.values(groupQuantities).reduce((sum, qty) => sum + qty, 0) - currentQty;
      
      // Verificar se pode incrementar
      if (increment > 0 && group.selection_limit > 0 && currentTotal + currentQty + increment > group.selection_limit) {
        return prev; // Não exceder o limite
      }
      
      const newQty = Math.max(0, currentQty + increment);
      
      return {
        ...prev,
        [groupId]: {
          ...groupQuantities,
          [optionId]: newQty
        }
      };
    });
  };
  
  // Função auxiliar para verificar se é grupo de seleção única
  const isSingleSelectionGroup = (group: any) => {
    return group.selection_limit === 1;
  };
  
  // Função para seleção única (radio)
  const selectSingleOption = (groupId: string, optionId: string) => {
    setBuilderQuantities(prev => ({
      ...prev,
      [groupId]: { [optionId]: 1 }
    }));
  };

  // Gerenciar seleções de produtos do combo
  const updateComboSelection = (productId: string, increment: number) => {
    setComboSelections(prev => {
      const current = prev[productId] || 0;
      const newValue = Math.max(0, current + increment);
      return { ...prev, [productId]: newValue };
    });
  };

  // Verificar se todos os grupos obrigatórios do builder têm seleções
  const canAddBuilder = useCallback(() => {
    return builderGroups.every(group => {
      const quantities = builderQuantities[group.id] || {};
      const totalSelected = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
      
      // Para grupos com limite 0 (sem restrição), é opcional
      if (group.selection_limit === 0) return true;
      
      // Para outros grupos, deve ter pelo menos 1 seleção
      return totalSelected > 0;
    });
  }, [builderGroups, builderQuantities]);

  // Verificar se o combo tem seleções válidas
  const canAddCombo = useCallback(() => {
    const totalSelected = Object.values(comboSelections).reduce((sum, qty) => sum + qty, 0);
    const capacity = selectedProduct?.combo_capacity || 9;
    return totalSelected === capacity; // Deve ter exatamente a capacidade
  }, [comboSelections, selectedProduct]);

  // Formatar preço para exibição
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  // Obter rótulo para o tipo de produto
  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'kg': return '/kg';
      case 'unidade': return '/unid';
      case 'caixa': return '/caixa';
      case 'pacote': return '/pacote';
      default: return '';
    }
  };

  // Remover item do orçamento
  const handleRemoveItem = (index: number) => {
    Alert.alert(
      'Remover Item',
      'Deseja remover este item do orçamento?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Remover', 
          style: 'destructive',
          onPress: () => {
            const newItems = [...selectedProducts];
            newItems.splice(index, 1);
            setSelectedProducts(newItems);
            // Atualizar o contexto do orçamento
            // Nota: Isso depende de como o contexto está implementado
            // Aqui estamos assumindo que há uma forma de substituir todos os itens
            // Se não houver, será necessário implementar uma lógica para remover item por item
            showToast('Item removido!', 'success');
          }
        },
      ]
    );
  };

  // Renderizar informações do cliente
  const renderClientInfo = () => {
    if (!quotation.client) return null;
    
    // Encontrar o endereço selecionado
    const selectedAddress = quotation.client.addresses?.find(
      address => address.id === quotation.selectedAddressId
    );
    
    // Formatar endereço para exibição
    const formattedAddress = selectedAddress ? 
      `${selectedAddress.street || 'Rua não informada'}, ${selectedAddress.complement ? selectedAddress.complement + ' - ' : ''}${selectedAddress.city || 'Cidade não informada'}/${selectedAddress.state || 'Estado não informado'}` : 
      'Endereço não selecionado';
    
    return (
      <View style={styles.clientInfo}>
        <View style={styles.clientAvatar}>
          <Text style={styles.clientAvatarText}>
            {quotation.client.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.clientDetails}>
          <Text style={styles.clientName}>{quotation.client.name}</Text>
          <Text style={styles.clientAddress} numberOfLines={1}>{formattedAddress}</Text>
        </View>
      </View>
    );
  };

  // Renderizar card de produto
  const renderProductCard = ({ item }: { item: Product }) => {
    // Contar quantos deste produto já foram adicionados
    const itemCount = selectedProducts.filter(i => i.product.id === item.id).reduce(
      (count, item) => count + item.quantity, 0
    );
    
    return (
      <TouchableOpacity 
        style={styles.productCard}
        onPress={() => openAddItem(item)}
        activeOpacity={0.7}
      >
        <View style={styles.productImageContainer}>
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.productImage} />
          ) : (
            <View style={styles.productImagePlaceholder}>
              <Ionicons name="image" size={32} color={Theme.colors.textSecondary} />
            </View>
          )}
        </View>
        
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.productPrice}>
            {formatPrice(item.base_price)}{getTypeLabel(item.type)}
          </Text>
        </View>
        
        <View style={styles.addButtonContainer}>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => openAddItem(item)}
          >
            <Ionicons name="add" size={24} color={Theme.colors.primary} />
          </TouchableOpacity>
          
          {itemCount > 0 && (
            <View style={styles.quantityBadge}>
              <Text style={styles.quantityText}>{itemCount}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // Renderizar seção de categoria
  const renderCategorySection = ({ item }: { item: Category }) => {
    const products = filteredProductsByCategory()[item.id] || [];
    if (products.length === 0) return null;
    
    return (
      <View style={styles.categorySection}>
        <Text style={styles.categoryTitle}>{item.name}</Text>
        <FlatList
          data={products}
          renderItem={renderProductCard}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.productList}
        />
      </View>
    );
  };

  // Renderizar seção Monte o Seu (BUILDER)
  const renderBuilderSection = () => {
    // Filtrar produtos builder se houver busca
    const filteredBuilders = searchQuery.trim() ? 
      builderProducts.filter(product => 
        product.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
      ) : builderProducts;

    if (filteredBuilders.length === 0) return null;

    return (
      <View style={styles.categorySection}>
        <Text style={styles.categoryTitle}>Monte o Seu</Text>
        <FlatList
          data={filteredBuilders}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.builderProductCard}
              onPress={() => openAddItem(item)}
              activeOpacity={0.7}
            >
              <View style={styles.productImageContainer}>
                {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.productImage} />
                ) : (
                  <View style={styles.productImagePlaceholder}>
                    <Ionicons name="image" size={32} color={Theme.colors.textSecondary} />
                  </View>
                )}
              </View>
              
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.builderProductPrice}>
                  A partir de {formatPrice(item.base_price)}{getTypeLabel(item.type)}
                </Text>
              </View>
              
              <View style={styles.addButtonContainer}>
                <TouchableOpacity
                  style={styles.builderAddButton}
                  onPress={() => openAddItem(item)}
                >
                  <Ionicons name="add" size={24} color={Theme.colors.primary} />
                </TouchableOpacity>
                
                {selectedProducts.filter(i => i.product.id === item.id).length > 0 && (
                  <View style={styles.quantityBadge}>
                    <Text style={styles.quantityText}>
                      {selectedProducts.filter(i => i.product.id === item.id).reduce((count, item) => count + item.quantity, 0)}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.productList}
        />
      </View>
    );
  };

  // Renderizar modal de produto simples
  const renderSimpleProductModal = () => (
    <Modal
      visible={itemModalVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setItemModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedProduct?.name}</Text>
            <TouchableOpacity onPress={() => setItemModalVisible(false)}>
              <Ionicons name="close" size={24} color={Theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          {selectedProduct?.type === 'kg' ? (
            <>
              <Text style={styles.modalLabel}>Peso (kg):</Text>
              <TextInput
                style={styles.modalInput}
                value={itemWeight}
                onChangeText={setItemWeight}
                keyboardType="decimal-pad"
                placeholder="Peso em kg"
              />
              <View style={styles.quickWeightOptions}>
                {[0.5, 1, 1.5, 2, 2.5, 3].map(weight => (
                  <TouchableOpacity
                    key={weight}
                    style={styles.quickWeightButton}
                    onPress={() => setItemWeight(weight.toString())}
                  >
                    <Text style={styles.quickWeightText}>{weight} kg</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.modalLabel}>Quantidade:</Text>
              <TextInput
                style={styles.modalInput}
                value={itemQuantity}
                onChangeText={setItemQuantity}
                keyboardType="number-pad"
                placeholder="Quantidade"
              />
              <View style={styles.quickQuantityOptions}>
                {[1, 2, 3, 5, 10].map(qty => (
                  <TouchableOpacity
                    key={qty}
                    style={styles.quickQuantityButton}
                    onPress={() => setItemQuantity(qty.toString())}
                  >
                    <Text style={styles.quickQuantityText}>{qty}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          
          <TouchableOpacity
            style={styles.modalButton}
            onPress={handleAddSimpleItem}
          >
            <Text style={styles.modalButtonText}>Adicionar ao Orçamento</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Renderizar modal de combo
  const renderComboModal = () => {
    const capacity = selectedProduct?.combo_capacity || 9;
    const totalSelected = Object.values(comboSelections).reduce((sum, qty) => sum + qty, 0);
    const remainingSlots = capacity - totalSelected;
    
    return (
      <Modal
        visible={comboModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setComboModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.comboModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedProduct?.name}</Text>
              <TouchableOpacity onPress={() => setComboModalVisible(false)}>
                <Ionicons name="close" size={24} color={Theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.comboInfoCard}>
              <View style={styles.comboInfoRow}>
                <Ionicons name="cube-outline" size={20} color={Theme.colors.primary} />
                <Text style={styles.comboInfoText}>
                  Capacidade: <Text style={styles.comboInfoBold}>{capacity} unidades por caixa</Text>
                </Text>
              </View>
              <View style={styles.comboInfoRow}>
                <Ionicons name="checkmark-circle-outline" size={20} color={capacity === totalSelected ? Theme.colors.success : Theme.colors.textSecondary} />
                <Text style={styles.comboInfoText}>
                  Selecionados: <Text style={styles.comboInfoBold}>{totalSelected}/{capacity}</Text>
                </Text>
              </View>
              {remainingSlots > 0 && (
                <View style={styles.comboInfoRow}>
                  <Ionicons name="add-circle-outline" size={20} color={Theme.colors.warning} />
                  <Text style={styles.comboInfoText}>
                    Restam: <Text style={styles.comboInfoBold}>{remainingSlots} vagas</Text>
                  </Text>
                </View>
              )}
            </View>
            
            <Text style={styles.modalLabel}>Quantidade de caixas:</Text>
            <View style={styles.quantitySelector}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setComboBoxes(prev => String(Math.max(1, Number(prev) - 1)))}
              >
                <Ionicons name="remove" size={20} color={Theme.colors.primary} />
              </TouchableOpacity>
              <Text style={styles.quantitySelectorText}>{comboBoxes}</Text>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setComboBoxes(prev => String(Number(prev) + 1))}
              >
                <Ionicons name="add" size={20} color={Theme.colors.primary} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalLabel}>Selecione os sabores:</Text>
            <Text style={styles.modalSubLabel}>
              Escolha exatamente {capacity} unidades. Você pode repetir o mesmo sabor.
            </Text>
            
            <ScrollView style={styles.comboProductList}>
              {availableComboProducts.map(product => {
                const quantity = comboSelections[product.id] || 0;
                return (
                  <View key={product.id} style={styles.comboProductItem}>
                    <View style={styles.comboProductInfo}>
                      <Text style={styles.comboProductName}>{product.name}</Text>
                      <Text style={styles.comboProductPrice}>{formatPrice(product.base_price)}</Text>
                    </View>
                    <View style={styles.comboQuantityControl}>
                      <TouchableOpacity
                        style={[styles.comboQuantityButton, quantity === 0 && styles.comboQuantityButtonDisabled]}
                        onPress={() => updateComboSelection(product.id, -1)}
                        disabled={quantity === 0}
                      >
                        <Ionicons 
                          name="remove" 
                          size={18} 
                          color={quantity === 0 ? Theme.colors.textTertiary : Theme.colors.primary} 
                        />
                      </TouchableOpacity>
                      <View style={styles.comboQuantityDisplay}>
                        <Text style={styles.comboQuantityText}>{quantity}</Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.comboQuantityButton, remainingSlots === 0 && styles.comboQuantityButtonDisabled]}
                        onPress={() => updateComboSelection(product.id, 1)}
                        disabled={remainingSlots === 0}
                      >
                        <Ionicons 
                          name="add" 
                          size={18} 
                          color={remainingSlots === 0 ? Theme.colors.textTertiary : Theme.colors.primary} 
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
            
            <View style={styles.comboTotal}>
              <Text style={styles.comboTotalText}>
                Total: {formatPrice((Number(selectedProduct?.base_price) || 0) * Number(comboBoxes))}
              </Text>
            </View>
            
            <TouchableOpacity
              style={[styles.modalButton, totalSelected !== capacity && styles.modalButtonDisabled]}
              onPress={handleAddComboItem}
              disabled={totalSelected !== capacity}
            >
              <Text style={styles.modalButtonText}>
                {totalSelected === capacity ? 'Adicionar ao Orçamento' : `Selecione mais ${capacity - totalSelected} unidade(s)`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  // Renderizar modal de builder
  const renderBuilderModal = () => {
    const extraCost = Object.entries(builderQuantities).reduce((total, [groupId, optionQuantities]) => {
      return total + Object.entries(optionQuantities).reduce((groupTotal, [optionId, qty]) => {
        const option = builderOptions[groupId]?.find(o => o.id === optionId);
        return groupTotal + ((Number(option?.extra_cost) || 0) * qty);
      }, 0);
    }, 0);
    
    const basePrice = Number(selectedProduct?.base_price) || 0;
    const finalUnitPrice = basePrice + extraCost;
    const quantity = selectedProduct?.type === 'kg' ? Number(itemWeight) || 1 : Number(itemQuantity) || 1;
    
    return (
      <Modal
        visible={builderModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBuilderModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.builderModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Monte seu {selectedProduct?.name}</Text>
              <TouchableOpacity onPress={() => setBuilderModalVisible(false)}>
                <Ionicons name="close" size={24} color={Theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.builderPriceCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Preço base:</Text>
                <Text style={styles.priceValue}>{formatPrice(basePrice)}</Text>
              </View>
              {extraCost > 0 && (
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Extras:</Text>
                  <Text style={styles.priceValue}>+ {formatPrice(extraCost)}</Text>
                </View>
              )}
              <View style={[styles.priceRow, styles.priceRowTotal]}>
                <Text style={styles.priceLabelTotal}>Preço unitário:</Text>
                <Text style={styles.priceValueTotal}>{formatPrice(finalUnitPrice)}</Text>
              </View>
            </View>
            
            {selectedProduct?.type === 'kg' ? (
              <>
                <Text style={styles.modalLabel}>Peso (kg):</Text>
                <View style={styles.weightSelector}>
                  <View style={styles.quickWeightOptions}>
                    {[0.5, 1, 1.5, 2, 2.5, 3].map(weight => (
                      <TouchableOpacity
                        key={weight}
                        style={[styles.quickWeightButton, itemWeight === weight.toString() && styles.quickWeightButtonActive]}
                        onPress={() => setItemWeight(weight.toString())}
                      >
                        <Text style={[styles.quickWeightText, itemWeight === weight.toString() && styles.quickWeightTextActive]}>
                          {weight} kg
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.modalInput}
                    value={itemWeight}
                    onChangeText={setItemWeight}
                    keyboardType="decimal-pad"
                    placeholder="Peso personalizado"
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.modalLabel}>Quantidade:</Text>
                <View style={styles.quantitySelector}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() => setItemQuantity(prev => String(Math.max(1, Number(prev) - 1)))}
                  >
                    <Ionicons name="remove" size={20} color={Theme.colors.primary} />
                  </TouchableOpacity>
                  <Text style={styles.quantitySelectorText}>{itemQuantity}</Text>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() => setItemQuantity(prev => String(Number(prev) + 1))}
                  >
                    <Ionicons name="add" size={20} color={Theme.colors.primary} />
                  </TouchableOpacity>
                </View>
              </>
            )}
            
            <ScrollView style={styles.builderGroupsList} showsVerticalScrollIndicator={false}>
              {builderGroups.map(group => {
                const options = builderOptions[group.id] || [];
                const quantities = builderQuantities[group.id] || {};
                const totalSelected = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
                const isSingleSelect = isSingleSelectionGroup(group);
                
                return (
                  <View key={group.id} style={styles.builderGroup}>
                    <View style={styles.builderGroupHeader}>
                      <Text style={styles.builderGroupTitle}>{group.title}</Text>
                      <View style={styles.builderGroupBadge}>
                        <Text style={styles.builderGroupBadgeText}>
                          {totalSelected}/{group.selection_limit || '∞'}
                        </Text>
                      </View>
                    </View>
                    
                    <Text style={styles.builderGroupSubtitle}>
                      {isSingleSelect 
                        ? 'Escolha uma opção'
                        : `Escolha até ${group.selection_limit || 'quantas'} opções (pode repetir)`
                      }
                    </Text>
                    
                    {options.map(option => {
                      const quantity = quantities[option.id] || 0;
                      const isSelected = quantity > 0;
                      const extraCostText = option.extra_cost ? ` (+${formatPrice(option.extra_cost)})` : '';
                      
                      return (
                        <View key={option.id} style={[styles.builderOption, isSelected && styles.builderOptionSelected]}>
                          <View style={styles.builderOptionContent}>
                            <Text style={[styles.builderOptionName, isSelected && styles.builderOptionNameSelected]}>
                              {option.name}
                            </Text>
                            {(option.extra_cost || 0) > 0 && (
                              <Text style={[styles.builderOptionPrice, isSelected && styles.builderOptionPriceSelected]}>
                                {extraCostText}
                              </Text>
                            )}
                          </View>
                          
                          {isSingleSelect ? (
                            // Modo radio - seleção única
                            <TouchableOpacity
                              style={[styles.builderCheckbox, isSelected && styles.builderCheckboxSelected]}
                              onPress={() => selectSingleOption(group.id, option.id)}
                            >
                              {isSelected && (
                                <Ionicons name="radio-button-on" size={16} color="#fff" />
                              )}
                            </TouchableOpacity>
                          ) : (
                            // Modo quantidade - seleção múltipla com quantidades
                            <View style={styles.builderQuantityControl}>
                              <TouchableOpacity
                                style={[styles.builderQuantityButton, quantity === 0 && styles.builderQuantityButtonDisabled]}
                                onPress={() => updateBuilderQuantity(group.id, option.id, -1)}
                                disabled={quantity === 0}
                              >
                                <Ionicons 
                                  name="remove" 
                                  size={16} 
                                  color={quantity === 0 ? Theme.colors.textTertiary : Theme.colors.primary} 
                                />
                              </TouchableOpacity>
                              <View style={styles.builderQuantityDisplay}>
                                <Text style={styles.builderQuantityText}>{quantity}</Text>
                              </View>
                              <TouchableOpacity
                                style={[styles.builderQuantityButton, (group.selection_limit > 0 && totalSelected >= group.selection_limit) && styles.builderQuantityButtonDisabled]}
                                onPress={() => updateBuilderQuantity(group.id, option.id, 1)}
                                disabled={group.selection_limit > 0 && totalSelected >= group.selection_limit}
                              >
                                <Ionicons 
                                  name="add" 
                                  size={16} 
                                  color={(group.selection_limit > 0 && totalSelected >= group.selection_limit) ? Theme.colors.textTertiary : Theme.colors.primary} 
                                />
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </ScrollView>
            
            <View style={styles.builderTotal}>
              <Text style={styles.builderTotalText}>
                Total: {formatPrice(finalUnitPrice * quantity)}
              </Text>
            </View>
            
            <TouchableOpacity
              style={[styles.modalButton, !canAddBuilder() && styles.modalButtonDisabled]}
              onPress={handleAddBuilderItem}
              disabled={!canAddBuilder()}
            >
              <Text style={styles.modalButtonText}>
                {canAddBuilder() ? 'Adicionar ao Orçamento' : 'Complete as seleções obrigatórias'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  // Renderizar item do carrinho no modal com detalhes das personalizações
  const renderCartItem = ({ item, index }: { item: BudgetItemDraft; index: number }) => {
    // Função para renderizar detalhes do combo
    const renderComboDetails = () => {
      if (!item.attributes?.selections) return null;
      
      // Verificar se é o novo formato com nomes ou o formato antigo
      const selections = item.attributes.selections;
      const capacity = item.attributes.combo_capacity || 9;
      
      if (typeof selections === 'object' && !Array.isArray(selections)) {
        const selectionEntries = Object.entries(selections).filter(([_, data]: [string, any]) => {
          return (typeof data === 'object' && data.quantity > 0) || (typeof data === 'number' && data > 0);
        });
        
        if (selectionEntries.length === 0) return null;
        
        return (
          <View style={styles.cartItemCustomizations}>
            <Text style={styles.cartItemCustomizationTitle}>
              Sabores selecionados ({capacity} unidades):
            </Text>
            {selectionEntries.map(([productId, data]) => {
              if (!data) return null;
              const quantity = typeof data === 'object' && 'quantity' in data ? (data as any).quantity : data;
              const name = typeof data === 'object' && 'name' in data ? (data as any).name : `Sabor ${productId.slice(-4)}`;
              
              return (
                <Text key={productId} style={styles.cartItemCustomizationItem}>
                  • {quantity}x {name}
                </Text>
              );
            })}
          </View>
        );
      }
      
      return null;
    };
    
    // Função para renderizar detalhes do builder (Monte o Seu)
    const renderBuilderDetails = () => {
      if (!item.attributes?.selections || !Array.isArray(item.attributes.selections)) return null;
      
      return (
        <View style={styles.cartItemCustomizations}>
          <Text style={styles.cartItemCustomizationTitle}>Customizações:</Text>
          {item.attributes.selections.map((group: any, groupIndex: number) => {
            if (!group.options || group.options.length === 0) return null;
            
            return (
              <View key={groupIndex} style={styles.cartItemCustomizationGroup}>
                <Text style={styles.cartItemCustomizationGroupTitle}>{group.title}:</Text>
                {group.options.map((option: any, optionIndex: number) => {
                  if (!option || !option.name) return null;
                  
                  const quantityText = option.quantity > 1 ? `${option.quantity}x ` : '';
                  const priceText = option.extra_cost > 0 ? ` (+${formatPrice(option.extra_cost)})` : '';
                  
                  return (
                    <Text key={optionIndex} style={styles.cartItemCustomizationItem}>
                      • {quantityText}{option.name}{priceText}
                    </Text>
                  );
                })}
              </View>
            );
          })}
          {item.attributes.extraCost > 0 && (
            <Text style={styles.cartItemExtraCost}>
              Extras: +{formatPrice(item.attributes.extraCost)}
            </Text>
          )}
        </View>
      );
    };
    
    // Função para renderizar atributos especiais (peso, sabores de caixa, etc.)
    const renderSpecialAttributes = () => {
      const attrs = item.attributes || {};
      const specialItems = [];
      
      // Peso para produtos por kg
      if (attrs.weight && (item.product as any).type === 'kg') {
        specialItems.push(`Peso: ${attrs.weight}kg`);
      }
      
      // Sabores para caixas
      if (attrs.flavors && Array.isArray(attrs.flavors) && attrs.flavors.length > 0) {
        specialItems.push(`Sabores: ${attrs.flavors.join(', ')}`);
      }
      
      if (specialItems.length === 0) return null;
      
      return (
        <View style={styles.cartItemCustomizations}>
          {specialItems.map((item, index) => (
            <Text key={index} style={styles.cartItemCustomizationItem}>
              • {item}
            </Text>
          ))}
        </View>
      );
    };
    
    // Determinar o tipo de produto e renderizar detalhes apropriados
    const renderCustomizations = () => {
      const productType = (item.product as any).product_type;
      if (productType === 'COMBO') {
        return renderComboDetails();
      } else if (productType === 'BUILDER') {
        return renderBuilderDetails();
      } else {
        return renderSpecialAttributes();
      }
    };
    
    return (
      <View style={styles.cartItem}>
        <View style={styles.cartItemInfo}>
          <View style={styles.cartItemHeader}>
            <Text style={styles.cartItemName}>{item.product.name}</Text>
            <View style={styles.cartItemTypeIndicator}>
              {(item.product as any).product_type === 'COMBO' && (
                <View style={styles.cartItemTypeBadge}>
                  <Text style={styles.cartItemTypeBadgeText}>COMBO</Text>
                </View>
              )}
              {(item.product as any).product_type === 'BUILDER' && (
                <View style={[styles.cartItemTypeBadge, styles.cartItemTypeBadgeBuilder]}>
                  <Text style={styles.cartItemTypeBadgeText}>PERSONALIZADO</Text>
                </View>
              )}
            </View>
          </View>
          
          <Text style={styles.cartItemDetails}>
            {item.quantity} {getTypeLabel(item.product.type).replace('/', '')} x {formatPrice(item.unitPrice)}
          </Text>
          
          {renderCustomizations()}
        </View>
        
        <View style={styles.cartItemActions}>
          <Text style={styles.cartItemPrice}>{formatPrice(item.totalPrice)}</Text>
          <TouchableOpacity 
            style={styles.removeCartItemButton}
            onPress={() => handleRemoveItem(index)}
          >
            <Ionicons name="trash-outline" size={20} color={Theme.colors.error} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Renderizar modal do carrinho
  const renderCartModal = () => (
    <Modal
      visible={cartModalVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setCartModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.cartModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Carrinho ({selectedProducts.length} itens)</Text>
            <TouchableOpacity onPress={() => setCartModalVisible(false)}>
              <Ionicons name="close" size={24} color={Theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          {selectedProducts.length > 0 ? (
            <>
              <FlatList
                data={selectedProducts}
                renderItem={renderCartItem}
                keyExtractor={(item, index) => `cart-${item.product.id}-${index}-${item.totalPrice}`}
                style={styles.cartItemsList}
                showsVerticalScrollIndicator={false}
              />
              
              <View style={styles.cartTotalContainer}>
                <View style={styles.cartTotalRow}>
                  <Text style={styles.cartTotalLabel}>Total:</Text>
                  <Text style={styles.cartTotalValue}>{formatPrice(calculateTotal())}</Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.emptyCartContainer}>
              <Ionicons name="cart-outline" size={48} color={Theme.colors.textSecondary} />
              <Text style={styles.emptyCartText}>Carrinho vazio</Text>
              <Text style={styles.emptyCartSubtext}>Adicione produtos do catálogo</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
  const calculateTotal = () => {
    return selectedProducts.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  // Verificar se pode avançar para o próximo passo
  const canProceed = selectedProducts.length > 0;

  // Avançar para o próximo passo
  const handleNext = () => {
    if (!canProceed) {
      Alert.alert('Atenção', 'Adicione pelo menos um produto ao orçamento para continuar.');
      return;
    }
    nextStep();
    router.push('/budgets/steps/step3');
  };

  // Voltar para o passo anterior
  const handleBack = () => {
    previousStep();
    router.push('/budgets/steps/step1');
  };

  // Buscar o endereço selecionado
  const [selectedAddress, setSelectedAddress] = useState<ClientAddress | null>(null);

  useEffect(() => {
    if (!quotation.client || !quotation.selectedAddressId) {
      setSelectedAddress(null);
      return;
    }

    const loadSelectedAddress = async () => {
      try {
        const { data, error } = await supabase
          .from('client_addresses')
          .select('*')
          .eq('id', quotation.selectedAddressId)
          .single();

        if (error) throw error;
        setSelectedAddress(data as ClientAddress);
      } catch (error) {
        console.error('Erro ao carregar endereço:', error);
        setSelectedAddress(null);
      }
    };

    loadSelectedAddress();
  }, [quotation.client, quotation.selectedAddressId]);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#FFFFFF' }}>
        <Header 
          title="Novo Orçamento - Produtos"
          showBackButton 
          onBackPress={handleBack}
          showNotifications={false}
          rightComponent={
            <TouchableOpacity 
              style={styles.cartIconContainer}
              onPress={() => setCartModalVisible(true)}
            >
              <Ionicons name="cart-outline" size={24} color={Theme.colors.text} />
              {selectedProducts.length > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{selectedProducts.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          }
        />
      </SafeAreaView>
      
      {quotation.client && (
        <View style={styles.clientInfoSection}>
          <ClientInfoHeader 
            client={quotation.client} 
            address={selectedAddress} 
            deliveryDate={quotation.deliveryDate}
            deliveryTime={quotation.deliveryTime}
          />
        </View>
      )}
      
      <View style={styles.searchContainer}>
        <View style={[
          styles.searchInputContainer,
          isSearchFocused && styles.searchInputContainerFocused
        ]}>
          <Ionicons name="search" size={20} color={Theme.colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar produtos..."
            placeholderTextColor={Theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
          />
        </View>
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
            <Ionicons name="close-circle" size={20} color={Theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
          <Text style={styles.loadingText}>Carregando produtos...</Text>
        </View>
      ) : (
        <View style={styles.content}>
          <View style={styles.catalogContainer}>
            <FlatList
              data={categories}
              renderItem={renderCategorySection}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.catalogList}
              ListFooterComponent={renderBuilderSection}
              ListEmptyComponent={
                searchQuery.trim() ? (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="search-outline" size={48} color={Theme.colors.textSecondary} />
                    <Text style={styles.emptyText}>Nenhum produto encontrado para "{searchQuery}"</Text>
                    <Text style={styles.emptySubtext}>Tente uma busca diferente</Text>
                  </View>
                ) : (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="alert-circle-outline" size={48} color={Theme.colors.textSecondary} />
                    <Text style={styles.emptyText}>Nenhum produto encontrado</Text>
                  </View>
                )
              }
            />
          </View>
        </View>
      )}
      
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.continueButton, !canProceed && styles.continueButtonDisabled]} 
          onPress={handleNext}
          disabled={!canProceed}
        >
          <Text style={styles.continueButtonText}>Continuar</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      
      {renderSimpleProductModal()}
      {renderComboModal()}
      {renderBuilderModal()}
      {renderCartModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  // Header styles
  cartIconContainer: {
    position: 'relative',
    padding: 8,
  },
  cartBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: Theme.colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  clientInfoSection: {
    backgroundColor: Theme.colors.primary,
    paddingBottom: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Theme.colors.backgroundSecondary,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.md,
    paddingHorizontal: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  searchInputContainerFocused: {
    borderColor: '#333333',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: Theme.colors.text,
  },
  clearButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: Theme.colors.textSecondary,
  },
  content: {
    flex: 1,
  },
  catalogContainer: {
    flex: 1,
  },
  catalogList: {
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  productList: {
    paddingHorizontal: 12,
  },
  productCard: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 8,
    marginHorizontal: 4,
    marginBottom: 8,
    padding: 12,
    width: 140,
    ...Theme.shadows.small,
  },
  productImageContainer: {
    width: '100%',
    height: 80,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
    backgroundColor: Theme.colors.backgroundTertiary,
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  productImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundTertiary,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: Theme.colors.text,
    marginBottom: 4,
    lineHeight: 18,
  },
  productPrice: {
    fontSize: 12,
    color: Theme.colors.primary,
    fontWeight: '600',
  },
  // Estilos para produtos Builder
  builderProductCard: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 8,
    marginHorizontal: 4,
    marginBottom: 8,
    padding: 12,
    width: 160,
    ...Theme.shadows.small,
  },
  builderProductPrice: {
    fontSize: 12,
    color: Theme.colors.primary,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  builderAddButton: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 20,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  addButtonContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 20,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  quantityBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: Theme.colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: Theme.colors.textTertiary,
    textAlign: 'center',
    marginTop: 4,
  },
  // Footer sem espaço extra - SafeAreaView agora só envolve o header (igual ao step1)
  footer: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    backgroundColor: Theme.colors.backgroundSecondary,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: Theme.colors.primary,
    borderRadius: 8,
    width: '100%',
  },
  continueButtonDisabled: {
    backgroundColor: Theme.colors.neutralMuted,
  },
  continueButtonText: {
    marginRight: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: Theme.colors.text,
    marginBottom: 8,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: Theme.colors.text,
    backgroundColor: Theme.colors.backgroundSecondary,
    marginBottom: 16,
  },
  modalButton: {
    backgroundColor: Theme.colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalButtonDisabled: {
    backgroundColor: Theme.colors.neutralMuted,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Estilos para modal de combo
  comboModalContent: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    padding: 20,
    width: '95%',
    maxWidth: 500,
    maxHeight: '90%',
  },
  comboInfoCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  comboInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  comboInfoText: {
    marginLeft: 8,
    fontSize: 14,
    color: Theme.colors.text,
  },
  comboInfoBold: {
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  modalSubLabel: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  quantityButton: {
    backgroundColor: Theme.colors.background,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  quantitySelectorText: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
    marginHorizontal: 20,
    minWidth: 40,
    textAlign: 'center',
  },
  comboProductInfo: {
    flex: 1,
  },
  comboProductPrice: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  comboQuantityButton: {
    backgroundColor: Theme.colors.background,
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  comboQuantityButtonDisabled: {
    borderColor: Theme.colors.textTertiary,
    backgroundColor: Theme.colors.backgroundTertiary,
  },
  comboQuantityDisplay: {
    minWidth: 32,
    alignItems: 'center',
  },
  comboTotal: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 12,
    marginTop: 12,
    alignItems: 'center',
  },
  comboTotalText: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  // Estilos para modal de builder
  builderModalContent: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    padding: 20,
    width: '95%',
    maxWidth: 500,
    maxHeight: '90%',
  },
  builderPriceCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  priceRowTotal: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 8,
    marginTop: 8,
    marginBottom: 0,
  },
  priceLabel: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  priceValue: {
    fontSize: 14,
    color: Theme.colors.text,
    fontWeight: '500',
  },
  priceLabelTotal: {
    fontSize: 16,
    color: Theme.colors.text,
    fontWeight: '600',
  },
  priceValueTotal: {
    fontSize: 16,
    color: Theme.colors.primary,
    fontWeight: '700',
  },
  weightSelector: {
    marginBottom: 16,
  },
  quickWeightOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  quickWeightButton: {
    backgroundColor: Theme.colors.background,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  quickWeightButtonActive: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primary + '20',
  },
  quickWeightText: {
    fontSize: 14,
    color: Theme.colors.text,
  },
  quickWeightTextActive: {
    color: Theme.colors.primary,
    fontWeight: '600',
  },
  builderGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  builderGroupBadge: {
    backgroundColor: Theme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  builderGroupBadgeText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  builderGroupSubtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  builderOptionContent: {
    flex: 1,
  },
  builderOptionNameSelected: {
    color: Theme.colors.primary,
    fontWeight: '600',
  },
  builderOptionPrice: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  builderOptionPriceSelected: {
    color: Theme.colors.primary,
  },
  builderTotal: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 12,
    marginTop: 12,
    alignItems: 'center',
  },
  builderTotalText: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  // Estilos para controles de quantidade do builder
  builderQuantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  builderQuantityButton: {
    backgroundColor: Theme.colors.background,
    borderRadius: 16,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  builderQuantityButtonDisabled: {
    borderColor: Theme.colors.textTertiary,
    backgroundColor: Theme.colors.backgroundTertiary,
  },
  builderQuantityDisplay: {
    minWidth: 24,
    alignItems: 'center',
  },
  builderQuantityText: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  // Estilos para o modal de produto simples
  quickQuantityOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  quickQuantityButton: {
    backgroundColor: Theme.colors.background,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  quickQuantityText: {
    fontSize: 14,
    color: Theme.colors.text,
  },
  // Estilos para combo que estão faltando
  comboProductList: {
    maxHeight: 300,
    marginVertical: 12,
  },
  comboProductItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  comboProductName: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  comboQuantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  comboQuantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    minWidth: 30,
    textAlign: 'center',
  },
  // Estilos para builder que estão faltando
  builderGroupsList: {
    maxHeight: 340,
  },
  builderGroup: {
    marginBottom: 20,
  },
  builderGroupTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  builderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  builderOptionSelected: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primary + '20',
  },
  builderOptionName: {
    fontSize: 16,
    color: Theme.colors.text,
  },
  builderCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
  },
  builderCheckboxSelected: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primary,
  },
  // Estilos para informações do cliente que estão faltando
  clientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  clientAvatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  clientDetails: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  clientAddress: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  // Cart modal styles
  cartModalContent: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    padding: 20,
    width: '95%',
    maxWidth: 500,
    maxHeight: '85%',
  },
  cartItemsList: {
    maxHeight: 400,
    marginVertical: 12,
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  cartItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  cartItemInfo: {
    flex: 1,
    marginRight: 12,
  },
  cartItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    flex: 1,
    marginBottom: 4,
  },
  cartItemTypeIndicator: {
    marginLeft: 8,
  },
  cartItemTypeBadge: {
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cartItemTypeBadgeBuilder: {
    backgroundColor: '#9C27B0', // Cor roxa para builder
  },
  cartItemTypeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  cartItemDetails: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 8,
  },
  // Estilos para customizações no carrinho
  cartItemCustomizations: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  cartItemCustomizationTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  cartItemCustomizationGroup: {
    marginBottom: 6,
  },
  cartItemCustomizationGroupTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primary,
    marginBottom: 2,
  },
  cartItemCustomizationItem: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginLeft: 8,
    lineHeight: 16,
  },
  cartItemExtraCost: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.success,
    marginTop: 4,
    textAlign: 'right',
  },
  cartItemActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 60,
  },
  cartItemPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  removeCartItemButton: {
    padding: 8,
  },
  cartTotalContainer: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 16,
    marginTop: 8,
  },
  cartTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cartTotalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  cartTotalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  emptyCartContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyCartText: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginTop: 12,
    textAlign: 'center',
  },
  emptyCartSubtext: {
    fontSize: 14,
    color: Theme.colors.textTertiary,
    marginTop: 4,
    textAlign: 'center',
  },
});
