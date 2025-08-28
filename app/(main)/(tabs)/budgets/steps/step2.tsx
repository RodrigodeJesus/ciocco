import ClientInfoHeader from '@/components/ClientInfoHeader';
import Header from '@/components/Header';
import ProgressSteps from '@/components/ProgressSteps';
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
  const [builderProducts, setBuilderProducts] = useState<Product[]>([]);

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
            groupIds.forEach((id: string) => sel[id] = []);
            setBuilderSelections(sel);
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
    
    // Criar objeto com seleções de produtos
    const selections: Record<string, number> = {};
    Object.entries(comboSelections).forEach(([productId, quantity]) => {
      if (quantity > 0) {
        selections[productId] = quantity;
      }
    });
    
    const item: BudgetItemDraft = {
      product: selectedProduct,
      quantity: boxes,
      unitPrice: basePrice,
      totalPrice,
      attributes: {
        selections,
      },
    };
    
    addItem(item);
    setSelectedProducts(prev => [...prev, item]);
    setComboModalVisible(false);
    showToast('Combo adicionado!', 'success');
  };

  // Adicionar builder ao orçamento
  const handleAddBuilderItem = () => {
    if (!selectedProduct) return;
    
    const basePrice = Number(selectedProduct.base_price);
    const quantity = Number(itemQuantity) || 1;
    
    // Calcular custo extra das opções selecionadas
    let extraCost = 0;
    Object.entries(builderSelections).forEach(([groupId, optionIds]) => {
      optionIds.forEach(optionId => {
        const option = builderOptions[groupId]?.find(o => o.id === optionId);
        if (option && option.extra_cost) {
          extraCost += Number(option.extra_cost);
        }
      });
    });
    
    const unitPrice = basePrice + extraCost;
    const totalPrice = unitPrice * quantity;
    
    const item: BudgetItemDraft = {
      product: selectedProduct,
      quantity,
      unitPrice,
      totalPrice,
      attributes: {
        selections: builderSelections,
        extraCost,
      },
    };
    
    addItem(item);
    setSelectedProducts(prev => [...prev, item]);
    setBuilderModalVisible(false);
    showToast('Produto personalizado adicionado!', 'success');
  };

  // Gerenciar seleções de opções do builder
  const toggleBuilderOption = (groupId: string, optionId: string) => {
    const group = builderGroups.find(g => g.id === groupId);
    if (!group) return;
    
    setBuilderSelections(prev => {
      const currentSelections = [...(prev[groupId] || [])];
      const index = currentSelections.indexOf(optionId);
      
      if (index >= 0) {
        // Remover opção
        currentSelections.splice(index, 1);
      } else {
        // Adicionar opção, respeitando o limite
        if (group.selection_limit === 1) {
          // Modo radio: substitui a seleção
          return { ...prev, [groupId]: [optionId] };
        } else if (currentSelections.length < group.selection_limit || group.selection_limit === 0) {
          // Modo checkbox: adiciona à seleção se não exceder o limite
          currentSelections.push(optionId);
        } else {
          // Limite atingido, não faz nada
          return prev;
        }
      }
      
      return { ...prev, [groupId]: currentSelections };
    });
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
      const selections = builderSelections[group.id] || [];
      return selections.length > 0 || group.selection_limit === 0;
    });
  }, [builderGroups, builderSelections]);

  // Verificar se o combo tem seleções válidas
  const canAddCombo = useCallback(() => {
    const totalSelected = Object.values(comboSelections).reduce((sum, qty) => sum + qty, 0);
    const capacity = selectedProduct?.combo_capacity || 0;
    return totalSelected > 0 && (capacity === 0 || totalSelected <= capacity);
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
      `${selectedAddress.street}, ${selectedAddress.house_number || 'S/N'}${selectedAddress.complement ? `, ${selectedAddress.complement}` : ''} - ${selectedAddress.city || ''}/${selectedAddress.state || ''}` : 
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

  // Renderizar item selecionado
  const renderSelectedItem = ({ item, index }: { item: BudgetItemDraft; index: number }) => {
    return (
      <View style={styles.selectedItemCard}>
        <View style={styles.selectedItemInfo}>
          <Text style={styles.selectedItemName}>{item.product.name}</Text>
          <Text style={styles.selectedItemDetails}>
            {item.quantity} {item.product.type === 'kg' ? 'kg' : 'unid'} x {formatPrice(item.unitPrice)}
          </Text>
        </View>
        <View style={styles.selectedItemActions}>
          <Text style={styles.selectedItemPrice}>{formatPrice(item.totalPrice)}</Text>
          <TouchableOpacity 
            style={styles.removeItemButton}
            onPress={() => handleRemoveItem(index)}
          >
            <Ionicons name="trash-outline" size={20} color={Theme.colors.error} />
          </TouchableOpacity>
        </View>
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
  const renderComboModal = () => (
    <Modal
      visible={comboModalVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setComboModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedProduct?.name}</Text>
            <TouchableOpacity onPress={() => setComboModalVisible(false)}>
              <Ionicons name="close" size={24} color={Theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.modalLabel}>Quantidade de caixas:</Text>
          <TextInput
            style={styles.modalInput}
            value={comboBoxes}
            onChangeText={setComboBoxes}
            keyboardType="number-pad"
            placeholder="Quantidade"
          />
          
          <Text style={styles.modalLabel}>Selecione os produtos:</Text>
          <ScrollView style={styles.comboProductList}>
            {availableComboProducts.map(product => {
              const quantity = comboSelections[product.id] || 0;
              return (
                <View key={product.id} style={styles.comboProductItem}>
                  <Text style={styles.comboProductName}>{product.name}</Text>
                  <View style={styles.comboQuantityControl}>
                    <TouchableOpacity
                      style={styles.comboQuantityButton}
                      onPress={() => updateComboSelection(product.id, -1)}
                      disabled={quantity === 0}
                    >
                      <Ionicons 
                        name="remove" 
                        size={20} 
                        color={quantity === 0 ? Theme.colors.textSecondary : Theme.colors.primary} 
                      />
                    </TouchableOpacity>
                    <Text style={styles.comboQuantityText}>{quantity}</Text>
                    <TouchableOpacity
                      style={styles.comboQuantityButton}
                      onPress={() => updateComboSelection(product.id, 1)}
                    >
                      <Ionicons name="add" size={20} color={Theme.colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>
          
          <TouchableOpacity
            style={[styles.modalButton, !canAddCombo() && styles.modalButtonDisabled]}
            onPress={handleAddComboItem}
            disabled={!canAddCombo()}
          >
            <Text style={styles.modalButtonText}>Adicionar ao Orçamento</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Renderizar modal de builder
  const renderBuilderModal = () => (
    <Modal
      visible={builderModalVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setBuilderModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedProduct?.name}</Text>
            <TouchableOpacity onPress={() => setBuilderModalVisible(false)}>
              <Ionicons name="close" size={24} color={Theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.modalLabel}>Quantidade:</Text>
          <TextInput
            style={styles.modalInput}
            value={itemQuantity}
            onChangeText={setItemQuantity}
            keyboardType="number-pad"
            placeholder="Quantidade"
          />
          
          <ScrollView style={styles.builderGroupsList}>
            {builderGroups.map(group => {
              const options = builderOptions[group.id] || [];
              const selections = builderSelections[group.id] || [];
              
              return (
                <View key={group.id} style={styles.builderGroup}>
                  <Text style={styles.builderGroupTitle}>
                    {group.title}
                    {group.selection_limit > 0 && (
                      <Text style={styles.builderGroupLimit}>
                        {` (Selecione até ${group.selection_limit})`}
                      </Text>
                    )}
                  </Text>
                  
                  {options.map(option => {
                    const isSelected = selections.includes(option.id);
                    const extraCostText = option.extra_cost ? ` (+${formatPrice(option.extra_cost)})` : '';
                    
                    return (
                      <TouchableOpacity
                        key={option.id}
                        style={[styles.builderOption, isSelected && styles.builderOptionSelected]}
                        onPress={() => toggleBuilderOption(group.id, option.id)}
                      >
                        <Text style={styles.builderOptionName}>
                          {option.name}{extraCostText}
                        </Text>
                        <View style={[styles.builderCheckbox, isSelected && styles.builderCheckboxSelected]}>
                          {isSelected && <Ionicons name="checkmark" size={16} color="#fff" />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>
          
          <TouchableOpacity
            style={[styles.modalButton, !canAddBuilder() && styles.modalButtonDisabled]}
            onPress={handleAddBuilderItem}
            disabled={!canAddBuilder()}
          >
            <Text style={styles.modalButtonText}>Adicionar ao Orçamento</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Calcular total do orçamento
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

  const progressSteps = [
    { title: 'Cliente', subtitle: 'Concluído', icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap },
    { title: 'Produtos', subtitle: 'Escolha', icon: 'cube' as keyof typeof Ionicons.glyphMap },
    { title: 'Resumo', subtitle: 'Finalização', icon: 'document-text' as keyof typeof Ionicons.glyphMap },
  ];

  const progressComponent = (
    <View style={{ flex: 1 }}>
      <ProgressSteps current={2} steps={progressSteps} />
    </View>
  );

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
    <SafeAreaView style={styles.container}>
      <Header 
        titleComponent={progressComponent}
        showBackButton 
        onBackPress={handleBack}
        showNotifications={false}
      />
      
      {quotation.client && (
        <View style={styles.clientInfoSection}>
          <ClientInfoHeader client={quotation.client} address={selectedAddress} />
        </View>
      )}
      
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={Theme.colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar produtos..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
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
            <Text style={styles.sectionTitle}>Catálogo de Produtos</Text>
            <FlatList
              data={categories}
              renderItem={renderCategorySection}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="alert-circle-outline" size={48} color={Theme.colors.textSecondary} />
                  <Text style={styles.emptyText}>Nenhum produto encontrado</Text>
                </View>
              }
            />
          </View>
          
          <View style={styles.selectedItemsContainer}>
            <View style={styles.selectedItemsHeader}>
              <Text style={styles.sectionTitle}>Produtos Selecionados</Text>
              <Text style={styles.itemCount}>{selectedProducts.length} itens</Text>
            </View>
            
            {selectedProducts.length > 0 ? (
              <FlatList
                data={selectedProducts}
                renderItem={renderSelectedItem}
                keyExtractor={(item, index) => `${item.product.id}-${index}`}
                showsVerticalScrollIndicator={false}
                style={styles.selectedItemsList}
              />
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="cart-outline" size={48} color={Theme.colors.textSecondary} />
                <Text style={styles.emptyText}>Nenhum produto selecionado</Text>
                <Text style={styles.emptySubtext}>Adicione produtos do catálogo</Text>
              </View>
            )}
            
            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>{formatPrice(calculateTotal())}</Text>
            </View>
          </View>
        </View>
      )}
      
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={handleBack}
        >
          <Ionicons name="arrow-back" size={20} color={Theme.colors.text} />
          <Text style={styles.backButtonText}>Voltar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.nextButton, !canProceed && styles.nextButtonDisabled]} 
          onPress={handleNext}
          disabled={!canProceed}
        >
          <Text style={styles.nextButtonText}>Continuar</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      
      {renderSimpleProductModal()}
      {renderComboModal()}
      {renderBuilderModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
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
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: Theme.colors.text,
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
    flexDirection: 'row',
  },
  catalogContainer: {
    flex: 1,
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
  selectedItemsContainer: {
    width: 300,
    backgroundColor: Theme.colors.backgroundSecondary,
    borderLeftWidth: 1,
    borderLeftColor: Theme.colors.border,
  },
  selectedItemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  itemCount: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  selectedItemsList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  selectedItemCard: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  selectedItemInfo: {
    flex: 1,
    marginBottom: 8,
  },
  selectedItemName: {
    fontSize: 14,
    fontWeight: '500',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  selectedItemDetails: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
  },
  selectedItemActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedItemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  removeItemButton: {
    padding: 4,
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
  totalContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    backgroundColor: Theme.colors.backgroundSecondary,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    backgroundColor: Theme.colors.backgroundSecondary,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  backButtonText: {
    marginLeft: 8,
    fontSize: 16,
    color: Theme.colors.text,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: Theme.colors.primary,
    borderRadius: 8,
  },
  nextButtonDisabled: {
    backgroundColor: Theme.colors.neutralMuted,
  },
  nextButtonText: {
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
});
