import ClientInfoHeader from '@/components/ClientInfoHeader';
import Header from '@/components/Header';
import Toast from '@/components/Toast';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useQuotation } from '@/contexts/QuotationContext';
import { useToast } from '@/hooks/useToast';
import { notificationService } from '@/services/notifications';
import { BudgetItemDraft, ClientAddress } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Step3Screen() {
  const router = useRouter();
  const { showSuccess, showError, toast, hideToast } = useToast();
  const {
    quotation,
    setDiscount,
    setDeliveryFee,
    setNotes,
    previousStep,
    getSubtotal,
    getTotalDiscount,
    getTotalDeliveryFee,
    getTotal,
    clearQuotation,
    removeItem,
    canProceedToStep
  } = useQuotation();

  const [discountInput, setDiscountInput] = useState('0');
  const [deliveryFeeInput, setDeliveryFeeInput] = useState('0');
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [sharingLoading, setSharingLoading] = useState(false);
  const [printingLoading, setPrintingLoading] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<ClientAddress | null>(null);
  
  // Verificar se pode acessar este passo
  useEffect(() => {
    if (!canProceedToStep(3)) {
      Alert.alert(
        'Informações incompletas',
        'É necessário selecionar um cliente e adicionar produtos ao orçamento antes de prosseguir.',
        [{ text: 'Voltar', onPress: () => router.replace('/(main)/(tabs)/budgets/steps/step2') }]
      );
    }
  }, []);

  useEffect(() => {
    setDiscountInput(quotation.discount.toString());
    setDeliveryFeeInput(quotation.deliveryFee.toString());
    setNotesInput(quotation.notes || '');
  }, [quotation]);

  // Carregar endereço selecionado
  useEffect(() => {
    const loadSelectedAddress = async () => {
      if (!quotation.client || !quotation.selectedAddressId) {
        setSelectedAddress(null);
        return;
      }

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

  const handleDiscountChange = (value: string) => {
    setDiscountInput(value);
    const numValue = parseFloat(value.replace(',', '.')) || 0;
    setDiscount(numValue);
  };

  const handleDeliveryFeeChange = (value: string) => {
    setDeliveryFeeInput(value);
    const numValue = parseFloat(value.replace(',', '.')) || 0;
    setDeliveryFee(numValue);
  };

  const handleNotesChange = (value: string) => {
    setNotesInput(value);
    setNotes(value);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Função auxiliar para salvar orçamento no banco - reutilizável para salvar, compartilhar e imprimir
  const generateOrderCode = async (): Promise<string> => {
    try {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, '0');
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const year = String(now.getFullYear()).slice(-2);
      const datePrefix = `OC${day}${month}${year}`;
      
      // Buscar o último orçamento do dia para gerar o sequencial
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 59, 59, 999);
      
      const { data, error } = await supabase
        .from('budgets')
        .select('order_code')
        .gte('created_at', startOfDay.toISOString())
        .lte('created_at', endOfDay.toISOString())
        .like('order_code', `${datePrefix}%`)
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (error) {
        console.error('Erro ao buscar último código:', error);
        // Fallback: usar sequencial 001 se der erro
        return `${datePrefix}001`;
      }
      
      let sequencial = 1;
      if (data && data.length > 0 && data[0].order_code) {
        // Extrair o sequencial do último código (3 últimos dígitos)
        const lastCode = data[0].order_code;
        const lastSequencial = parseInt(lastCode.slice(-3));
        sequencial = lastSequencial + 1;
      }
      
      const sequencialStr = String(sequencial).padStart(3, '0');
      return `${datePrefix}${sequencialStr}`;
    } catch (error) {
      console.error('Erro ao gerar código do orçamento:', error);
      // Fallback: gerar código simples
      const now = new Date();
      const day = String(now.getDate()).padStart(2, '0');
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const year = String(now.getFullYear()).slice(-2);
      return `OC${day}${month}${year}001`;
    }
  };

  const saveBudgetToDatabase = async (): Promise<string | null> => {
    if (!quotation.client || !quotation.selectedAddressId || quotation.items.length === 0) {
      showError('Dados incompletos para salvar o orçamento.');
      return null;
    }

    try {
      // Gerar código do orçamento
      const orderCode = await generateOrderCode();
      
      // Preparar observações com desconto e taxa de entrega
      let notesWithDetails = quotation.notes || '';
      
      const discount = getTotalDiscount();
      const deliveryFee = getTotalDeliveryFee();
      const subtotal = getSubtotal();
      
      if (discount > 0 || deliveryFee > 0) {
        const detailsArray = [];
        detailsArray.push(`Subtotal: ${formatCurrency(subtotal)}`);
        
        if (discount > 0) {
          detailsArray.push(`Desconto: -${formatCurrency(discount)}`);
        }
        
        if (deliveryFee > 0) {
          detailsArray.push(`Taxa de Entrega: +${formatCurrency(deliveryFee)}`);
        }
        
        detailsArray.push(`Total Final: ${formatCurrency(getTotal())}`);
        
        const detailsText = '\n--- DETALHES DO ORÇAMENTO ---\n' + detailsArray.join('\n');
        notesWithDetails = notesWithDetails ? `${notesWithDetails}\n${detailsText}` : detailsText;
      }
      
      // Preparar snapshots para preservar dados no momento do orçamento
      const clientSnapshot = {
        id: quotation.client.id,
        name: quotation.client.name,
        whatsapp: quotation.client.whatsapp || null,
        created_at: quotation.client.createdAt
      };
      
      const addressSnapshot = selectedAddress ? {
        id: selectedAddress.id,
        street: selectedAddress.street,
        house_number: selectedAddress.house_number || null,
        complement: selectedAddress.complement || null,
        neighborhood: selectedAddress.neighborhood || null,
        city: selectedAddress.city,
        state: selectedAddress.state,
        zip_code: selectedAddress.zip_code || null
      } : null;
      
      // Get current user for created_by field
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Preparar dados do orçamento incluindo data e horário de entrega
      const budgetData = {
        client_id: quotation.client.id,
        total_amount: getTotal(),
        discount: getTotalDiscount(),
        delivery_fee: getTotalDeliveryFee(),
        notes: notesWithDetails,
        status: 'pendente',
        order_code: orderCode,
        delivery_date: quotation.deliveryDate,
        delivery_time: quotation.deliveryTime,
        client_snapshot: clientSnapshot,
        created_by: user.id,
        address_snapshot: addressSnapshot
      };

      console.log('Salvando orçamento com dados:', budgetData);

      // Salvar orçamento
      const { data: budget, error: budgetError } = await supabase
        .from('budgets')
        .insert([budgetData])
        .select('*')
        .single();

      if (budgetError) {
        console.error('Erro ao salvar orçamento:', budgetError);
        throw budgetError;
      }

      if (!budget) {
        throw new Error('Falha ao criar orçamento no banco de dados');
      }

      console.log('Orçamento salvo com sucesso, ID:', budget.id, 'Código:', orderCode);

      // Salvar itens do orçamento com customizações e snapshot do produto
      const budgetItems = quotation.items.map((item, index) => {
        // Criar snapshot do produto para preservar dados no momento do orçamento
        const productSnapshot = {
          id: item.product.id,
          name: item.product.name,
          category: (item.product as any).category || null,
          type: (item.product as any).type,
          base_price: (item.product as any).base_price || item.unitPrice,
          product_type: (item.product as any).product_type || 'SIMPLES',
          combo_capacity: (item.product as any).combo_capacity || null,
          attributes: (item.product as any).attributes || {},
          image_url: (item.product as any).image_url || null
        };
        
        const itemAttributes = {
          ...(item.attributes || {}),
          // Adicionar informações do orçamento no primeiro item para preservar os dados
          ...(index === 0 && {
            budget_details: {
              subtotal: getSubtotal(),
              discount: getTotalDiscount(),
              delivery_fee: getTotalDeliveryFee(),
              original_notes: quotation.notes,
              delivery_date: quotation.deliveryDate,
              delivery_time: quotation.deliveryTime,
              order_code: orderCode
            }
          })
        };
        
        return {
          budget_id: budget.id,
          product_id: item.product.id,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          total_price: item.totalPrice,
          attributes: itemAttributes,
          combo_selection: item.attributes?.combo_selection || null,
          product_snapshot: productSnapshot
        };
      });

      console.log('Salvando itens do orçamento:', budgetItems.length, 'itens');

      const { error: itemsError } = await supabase
        .from('budget_items')
        .insert(budgetItems);

      if (itemsError) {
        console.error('Erro ao salvar itens:', itemsError);
        // Se falhar ao salvar itens, tentar excluir o orçamento criado
        await supabase.from('budgets').delete().eq('id', budget.id);
        throw itemsError;
      }

      console.log('Itens salvos com sucesso!');

      // Criar notificações para usuários com notify_new_budget ativo (após salvar os itens)
      await createBudgetNotifications(budget.id, quotation.client.name, getTotal());

      return budget.id;
    } catch (error) {
      console.error('Erro ao salvar orçamento:', error);
      throw error;
    }
  };

  const handleSaveQuotation = async () => {
    setSaving(true);
    try {
      const budgetId = await saveBudgetToDatabase();
      
      if (budgetId) {
        showSuccess('Orçamento salvo com sucesso!');
        
        // Aguardar um momento para exibir o toast e depois navegar
        setTimeout(() => {
          clearQuotation();
          router.replace('/(main)/(tabs)/budgets');
        }, 1500);
      }

    } catch (error) {
      console.error('Erro ao salvar orçamento:', error);
      showError('Não foi possível salvar o orçamento. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (quotation.items.length === 0) {
      showError('Adicione produtos ao orçamento antes de compartilhar.');
      return;
    }
    
    setSharingLoading(true);
    try {
      // Salvar no banco antes de compartilhar
      const budgetId = await saveBudgetToDatabase();
      if (!budgetId) {
        showError('Erro ao salvar orçamento antes de compartilhar.');
        return;
      }
      
      const client = quotation.client!;
      
      const formatItemCustomizations = (item: BudgetItemDraft) => {
        const productType = (item.product as any).product_type;
        let customizations = '';
        
        if (productType === 'COMBO' && item.attributes?.selections) {
          const selections = item.attributes.selections;
          const capacity = item.attributes.combo_capacity || 9;
          
          if (typeof selections === 'object' && !Array.isArray(selections)) {
            const selectionEntries = Object.entries(selections).filter(([_, data]: [string, any]) => {
              return (typeof data === 'object' && data.quantity > 0) || (typeof data === 'number' && data > 0);
            });
            
            if (selectionEntries.length > 0) {
              customizations += `\n  _Sabores (${capacity} unidades):_\n`;
              selectionEntries.forEach(([productId, data]) => {
                if (!data) return;
                const quantity = typeof data === 'object' && data && 'quantity' in data ? (data as any).quantity : data;
                const name = typeof data === 'object' && data && 'name' in data ? (data as any).name : `Sabor ${productId.slice(-4)}`;
                customizations += `    • ${quantity}x ${name}\n`;
              });
            }
          }
        } else if (productType === 'BUILDER' && item.attributes?.selections && Array.isArray(item.attributes.selections)) {
          customizations += `\n  _Customizações:_\n`;
          
          item.attributes.selections.forEach((group: any) => {
            if (group.options && group.options.length > 0) {
              customizations += `    ${group.title}:\n`;
              group.options.forEach((option: any) => {
                if (option && option.name) {
                  const quantityText = option.quantity > 1 ? `${option.quantity}x ` : '';
                  const priceText = option.extra_cost > 0 ? ` (+${formatCurrency(option.extra_cost)})` : '';
                  customizations += `      • ${quantityText}${option.name}${priceText}\n`;
                }
              });
            }
          });
          
          if (item.attributes.extraCost > 0) {
            customizations += `    _Extras: +${formatCurrency(item.attributes.extraCost)}_\n`;
          }
        }
        
        return customizations;
      };
      
      const itemsText = quotation.items.map(item => {
        const baseText = `• ${item.product.name} - ${item.quantity} un - ${formatCurrency(item.totalPrice)}`;
        const customizations = formatItemCustomizations(item);
        return baseText + customizations;
      }).join('\n');
      
      const message = `
*Orçamento - Cioccoletti*

*Cliente:* ${client.name}
*Data:* ${new Date().toLocaleDateString('pt-BR')}

*Produtos:*
${itemsText}

*Subtotal:* ${formatCurrency(getSubtotal())}
${getTotalDiscount() > 0 ? `*Desconto:* -${formatCurrency(getTotalDiscount())}\n` : ''}${getTotalDeliveryFee() > 0 ? `*Taxa de Entrega:* +${formatCurrency(getTotalDeliveryFee())}\n` : ''}*TOTAL: ${formatCurrency(getTotal())}*

${quotation.notes ? `\n*Observações:*\n${quotation.notes}` : ''}
      `;

      await Share.share({
        message: message.trim(),
        title: 'Orçamento Cioccoletti'
      });
      
      showSuccess('Orçamento compartilhado e salvo!');
    } catch (error: any) {
      console.error('Erro ao compartilhar:', error);
      if (error?.message?.includes('salvar orçamento')) {
        showError('Não foi possível salvar o orçamento antes de compartilhar.');
      } else {
        showError('Não foi possível compartilhar o orçamento.');
      }
    } finally {
      setSharingLoading(false);
    }
  };

  const handlePrint = async () => {
    if (quotation.items.length === 0) {
      showError('Adicione produtos ao orçamento antes de imprimir.');
      return;
    }
    
    setPrintingLoading(true);
    try {
      // Salvar no banco antes de imprimir
      const budgetId = await saveBudgetToDatabase();
      if (!budgetId) {
        showError('Erro ao salvar orçamento antes de imprimir.');
        return;
      }
      
      const client = quotation.client!;
      
      const formatCustomizations = (item: BudgetItemDraft) => {
        const productType = (item.product as any).product_type;
        let customizationsHTML = '';
        
        if (productType === 'COMBO' && item.attributes?.selections) {
          const selections = item.attributes.selections;
          const capacity = item.attributes.combo_capacity || 9;
          
          if (typeof selections === 'object' && !Array.isArray(selections)) {
            const selectionEntries = Object.entries(selections).filter(([_, data]: [string, any]) => {
              return (typeof data === 'object' && data.quantity > 0) || (typeof data === 'number' && data > 0);
            });
            
            if (selectionEntries.length > 0) {
              customizationsHTML += `<div style="margin-top: 8px; font-size: 12px; color: #666;">`;
              customizationsHTML += `<strong>Sabores (${capacity} unidades):</strong><br>`;
              selectionEntries.forEach(([productId, data]) => {
                if (!data) return;
                const quantity = typeof data === 'object' && data && 'quantity' in data ? (data as any).quantity : data;
                const name = typeof data === 'object' && data && 'name' in data ? (data as any).name : `Sabor ${productId.slice(-4)}`;
                customizationsHTML += `• ${quantity}x ${name}<br>`;
              });
              customizationsHTML += `</div>`;
            }
          }
        } else if (productType === 'BUILDER' && item.attributes?.selections && Array.isArray(item.attributes.selections)) {
          customizationsHTML += `<div style="margin-top: 8px; font-size: 12px; color: #666;">`;
          customizationsHTML += `<strong>Customizações:</strong><br>`;
          
          item.attributes.selections.forEach((group: any) => {
            if (group.options && group.options.length > 0) {
              customizationsHTML += `<em>${group.title}:</em><br>`;
              group.options.forEach((option: any) => {
                if (option && option.name) {
                  const quantityText = option.quantity > 1 ? `${option.quantity}x ` : '';
                  const priceText = option.extra_cost > 0 ? ` (+${formatCurrency(option.extra_cost)})` : '';
                  customizationsHTML += `• ${quantityText}${option.name}${priceText}<br>`;
                }
              });
            }
          });
          
          if (item.attributes.extraCost > 0) {
            customizationsHTML += `<br><strong>Extras: +${formatCurrency(item.attributes.extraCost)}</strong>`;
          }
          customizationsHTML += `</div>`;
        }
        
        return customizationsHTML;
      };
      
      const itemsHTML = quotation.items.map(item => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee; vertical-align: top;">
            ${item.product.name}
            ${formatCustomizations(item)}
          </td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center; vertical-align: top;">${item.quantity}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right; vertical-align: top;">${formatCurrency(item.unitPrice)}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right; vertical-align: top;">${formatCurrency(item.totalPrice)}</td>
        </tr>
      `).join('');

      const html = `
        <html>
          <head>
            <meta charset="utf-8">
            <title>Orçamento - Cioccoletti</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .header { text-align: center; margin-bottom: 30px; }
              .client-info { margin-bottom: 20px; }
              .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
              .items-table th { background-color: #f5f5f5; padding: 12px; text-align: left; border-bottom: 2px solid #ddd; }
              .totals { margin-top: 20px; }
              .total-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
              .final-total { font-weight: bold; font-size: 18px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Cioccoletti</h1>
              <h2>Orçamento</h2>
              <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
            </div>
            
            <div class="client-info">
              <h3>Cliente:</h3>
              <p><strong>${client.name}</strong></p>
              <p>${client.whatsapp || ''}</p>
            </div>
            
            <table class="items-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th style="text-align: center;">Qtd.</th>
                  <th style="text-align: right;">Valor Unit.</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHTML}
              </tbody>
            </table>
            
            <div class="totals">
              <div class="total-row">
                <span>Subtotal:</span>
                <span>${formatCurrency(getSubtotal())}</span>
              </div>
              ${getTotalDiscount() > 0 ? `
                <div class="total-row">
                  <span>Desconto:</span>
                  <span>- ${formatCurrency(getTotalDiscount())}</span>
                </div>
              ` : ''}
              ${getTotalDeliveryFee() > 0 ? `
                <div class="total-row">
                  <span>Taxa de Entrega:</span>
                  <span>+ ${formatCurrency(getTotalDeliveryFee())}</span>
                </div>
              ` : ''}
              <div class="total-row final-total">
                <span>Total:</span>
                <span>${formatCurrency(getTotal())}</span>
              </div>
            </div>
            
            ${quotation.notes ? `
              <div style="margin-top: 30px;">
                <h3>Observações:</h3>
                <p>${quotation.notes}</p>
              </div>
            ` : ''}
          </body>
        </html>
      `;

      await Print.printAsync({
        html,
        printerUrl: undefined,
      });
      
      showSuccess('Orçamento impresso e salvo!');
    } catch (error: any) {
      console.error('Erro ao imprimir:', error);
      if (error?.message?.includes('salvar orçamento')) {
        showError('Não foi possível salvar o orçamento antes de imprimir.');
      } else {
        showError('Não foi possível imprimir o orçamento.');
      }
    } finally {
      setPrintingLoading(false);
    }
  };

  // Resto das funções serão adicionadas...
  
  const renderProductItem = ({ item, index }: { item: BudgetItemDraft; index: number }) => {
    // Função para renderizar detalhes do combo
    const renderComboDetails = () => {
      if (!item.attributes?.selections) return null;
      
      const selections = item.attributes.selections;
      const capacity = item.attributes.combo_capacity || 9;
      
      if (typeof selections === 'object' && !Array.isArray(selections)) {
        const selectionEntries = Object.entries(selections).filter(([_, data]: [string, any]) => {
          return (typeof data === 'object' && data.quantity > 0) || (typeof data === 'number' && data > 0);
        });
        
        if (selectionEntries.length === 0) return null;
        
        return (
          <View style={styles.customizations}>
            <Text style={styles.customizationTitle}>
              Sabores selecionados ({capacity} unidades):
            </Text>
            {selectionEntries.map(([productId, data]) => {
              if (!data) return null;
              const quantity = typeof data === 'object' && data && 'quantity' in data ? (data as any).quantity : data;
              const name = typeof data === 'object' && data && 'name' in data ? (data as any).name : `Sabor ${productId.slice(-4)}`;
              
              return (
                <Text key={`combo-${productId}-${quantity}-${name}`} style={styles.customizationItem}>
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
        <View style={styles.customizations}>
          <Text style={styles.customizationTitle}>Customizações:</Text>
          {item.attributes.selections.map((group: any, groupIndex: number) => {
            if (!group.options || group.options.length === 0) return null;
            
            return (
              <View key={`group-${groupIndex}-${group.title || groupIndex}`} style={styles.customizationGroup}>
                <Text style={styles.customizationGroupTitle}>{group.title}:</Text>
                {group.options.map((option: any, optionIndex: number) => {
                  if (!option || !option.name) return null;
                  
                  const quantityText = option.quantity > 1 ? `${option.quantity}x ` : '';
                  const priceText = option.extra_cost > 0 ? ` (+${formatCurrency(option.extra_cost)})` : '';
                  
                  return (
                    <Text key={`option-${groupIndex}-${optionIndex}-${option.name}`} style={styles.customizationItem}>
                      • {quantityText}{option.name}{priceText}
                    </Text>
                  );
                })}
              </View>
            );
          })}
          {item.attributes.extraCost > 0 && (
            <Text style={styles.extraCost}>
              Extras: +{formatCurrency(item.attributes.extraCost)}
            </Text>
          )}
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
      }
      return null;
    };
    
    return (
      <View style={styles.productItem}>
        <View style={styles.productHeader}>
          <View style={styles.productNameContainer}>
            <Text style={styles.productName} numberOfLines={2}>{item.product.name}</Text>
            <View style={styles.productTypeIndicator}>
              {(item.product as any).product_type === 'COMBO' && (
                <View style={styles.productTypeBadge}>
                  <Text style={styles.productTypeBadgeText}>COMBO</Text>
                </View>
              )}
              {(item.product as any).product_type === 'BUILDER' && (
                <View style={[styles.productTypeBadge, styles.productTypeBadgeBuilder]}>
                  <Text style={styles.productTypeBadgeText}>PERSONALIZADO</Text>
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => removeItem(index)}
          >
            <Ionicons name="trash-outline" size={18} color="#ff4444" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.productDetails}>
          <Text style={styles.productQuantity}>
            Qtd: {item.quantity} {(item.product as any).type === 'kg' ? 'kg' : 'un'}
          </Text>
          <Text style={styles.productPrice}>
            {formatCurrency(item.unitPrice)} × {item.quantity}
          </Text>
        </View>
        
        {renderCustomizations()}
        
        <View style={styles.productTotal}>
          <Text style={styles.productTotalText}>{formatCurrency(item.totalPrice)}</Text>
        </View>
      </View>
    );
  };

  const createBudgetNotifications = async (budgetId: string, clientName: string, totalAmount: number) => {
    try {
      console.log('🔔 Criando notificações de novo orçamento para budget:', budgetId);
      console.log('👤 Cliente:', clientName);
      console.log('💰 Valor total:', totalAmount);
      
      // Get budget details for notification
      const { data: budgetData, error: budgetError } = await supabase
        .from('budgets_view')
        .select('*')
        .eq('budget_id', budgetId)
        .single();

      if (budgetError) {
        console.error('❌ Erro ao buscar dados do orçamento:', budgetError);
        return;
      }
      
      console.log('📋 Dados do orçamento:', budgetData);

      // Get products from budget items
      const { data: budgetItems, error: itemsError } = await supabase
        .from('budget_items')
        .select(`
          quantity,
          product_snapshot
        `)
        .eq('budget_id', budgetId);

      if (itemsError) {
        console.error('❌ Erro ao buscar itens do orçamento:', itemsError);
        return;
      }

      console.log('🛍️ Itens do orçamento:', budgetItems);

      // Extract product names from budget items
      const productNames = budgetItems?.map(item => {
        const snapshot = item.product_snapshot;
        return snapshot?.name || 'Produto';
      }) || [];
      
      console.log('📦 Nomes dos produtos:', productNames);

      // Get current user to exclude from notifications and get creator name
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get creator name from users table
      const { data: creatorData } = await supabase
        .from('users')
        .select('name')
        .eq('id', user.id)
        .single();
      
      const creatorName = creatorData?.name || 'Usuário';

      // Get all users who have notify_new_budget enabled and are approved (except the creator)
      const { data: users, error } = await supabase
        .from('users')
        .select('id')
        .eq('approved', true)
        .eq('notify_new_budget', true)
        .neq('id', user.id);

      if (error) {
        console.error('❌ Erro ao buscar usuários:', error);
        return;
      }

      console.log('👥 Usuários para notificar:', users);

      if (users && users.length > 0) {
        const recipientIds = users.map(user => user.id);
        
        // Criar uma notificação individual para cada usuário
        const notifications = users.map(user => ({
          user_id: user.id,
          title: 'Novo Orçamento Criado',
          message: `Novo orçamento criado para ${clientName} por ${creatorName}`,
          type: 'notify_new_budget',
          notification_type: 'notify_new_budget',
          data: { budget_id: budgetId, total_amount: totalAmount, creator_name: creatorName },
          delivery_date: budgetData.delivery_date,
          delivery_time: budgetData.delivery_time,
          client_name: clientName,
          client_whatsapp: budgetData.client_whatsapp,
          products_summary: productNames,
          order_value: totalAmount,
          budget_id: budgetId,
          recipients: recipientIds,
          created_at: new Date().toISOString(),
        }));

        console.log('📝 Notificações a serem criadas:', notifications);

        // Insert notifications for each user
        const { error: insertError } = await supabase.from('notifications').insert(notifications);
        
        if (insertError) {
          console.error('❌ Erro ao inserir notificações:', insertError);
        } else {
          console.log('✅ Notificações de novo orçamento criadas com sucesso!');
        }

        // Enviar push notifications
        try {
          await notificationService.sendPushNotification(recipientIds, {
            title: 'Novo Orçamento Criado',
            body: `Novo orçamento de ${clientName} - ${new Intl.NumberFormat('pt-BR', { 
              style: 'currency', 
              currency: 'BRL' 
            }).format(totalAmount)}`,
            data: { budget_id: budgetId, type: 'new_budget' },
            sound: 'default',
          });
        } catch (pushError) {
          console.error('❌ Erro ao enviar push notifications:', pushError);
        }
      } else {
        console.log('⚠️ Nenhum usuário encontrado para notificar sobre novo orçamento');
      }
    } catch (error) {
      console.error('❌ Erro ao criar notificações de novo orçamento:', error);
      console.error('❌ Stack trace:', error.stack);
      // Don't throw - budget was created successfully, notifications are secondary
    }
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title="Novo Orçamento - Resumo"
        showBackButton 
        onBackPress={() => router.back()}
        showNotifications={false}
      />
      
      {/* Informações do Cliente */}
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
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Lista de Produtos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Produtos Selecionados</Text>
          
          <FlatList
            data={quotation.items}
            keyExtractor={(item, index) => `product-${item.product.id}-${index}-${item.quantity}`}
            renderItem={renderProductItem}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          />
        </View>

        {/* Campos de Entrada */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ajustes</Text>
          
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Desconto</Text>
            <View style={styles.currencyInputContainer}>
              <Text style={styles.currencySymbol}>R$</Text>
              <TextInput
                style={styles.currencyInput}
                value={discountInput}
                onChangeText={handleDiscountChange}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={Theme.colors.textSecondary}
              />
            </View>
          </View>
          
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Taxa de Entrega</Text>
            <View style={styles.currencyInputContainer}>
              <Text style={styles.currencySymbol}>R$</Text>
              <TextInput
                style={styles.currencyInput}
                value={deliveryFeeInput}
                onChangeText={handleDeliveryFeeChange}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={Theme.colors.textSecondary}
              />
            </View>
          </View>
          
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Observações</Text>
            <TextInput
              style={styles.textAreaInput}
              value={notesInput}
              onChangeText={handleNotesChange}
              multiline
              numberOfLines={3}
              placeholder="Observações sobre o orçamento (opcional)"
              placeholderTextColor={Theme.colors.textSecondary}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Totais */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumo</Text>
          
          <View style={styles.totalsCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>{formatCurrency(getSubtotal())}</Text>
            </View>
            
            {getTotalDiscount() > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Desconto:</Text>
                <Text style={[styles.totalValue, styles.discountValue]}>
                  - {formatCurrency(getTotalDiscount())}
                </Text>
              </View>
            )}
            
            {getTotalDeliveryFee() > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Taxa de Entrega:</Text>
                <Text style={styles.totalValue}>+ {formatCurrency(getTotalDeliveryFee())}</Text>
              </View>
            )}
            
            <View style={[styles.totalRow, styles.finalTotalRow]}>
              <Text style={styles.finalTotalLabel}>Total:</Text>
              <Text style={styles.finalTotalValue}>{formatCurrency(getTotal())}</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Footer com Ações - removido botão voltar do footer conforme diretrizes de navegação */}
      <View style={styles.footer}>
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.iconButton} 
            onPress={handleShare}
            disabled={sharingLoading}
          >
            {sharingLoading ? (
              <ActivityIndicator color={Theme.colors.primary} size="small" />
            ) : (
              <Ionicons name="share-outline" size={24} color={Theme.colors.primary} />
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.iconButton} 
            onPress={handlePrint}
            disabled={printingLoading}
          >
            {printingLoading ? (
              <ActivityIndicator color={Theme.colors.primary} size="small" />
            ) : (
              <Ionicons name="print-outline" size={24} color={Theme.colors.primary} />
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSaveQuotation}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="checkmark" size={24} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  clientInfoSection: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 8,
  },
  content: { flex: 1 },
  section: { padding: 20, backgroundColor: '#fff', marginBottom: 8 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: Theme.colors.text, marginBottom: 16 },
  
  productItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  productNameContainer: {
    flex: 1,
    marginRight: 12,
  },
  productName: { fontSize: 16, fontWeight: '600', color: Theme.colors.text, marginBottom: 4 },
  productTypeIndicator: {
    flexDirection: 'row',
    marginTop: 4,
  },
  productTypeBadge: {
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 6,
  },
  productTypeBadgeBuilder: {
    backgroundColor: '#8B5CF6',
  },
  productTypeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  removeButton: { marginLeft: 12, padding: 4 },
  productDetails: { marginBottom: 8 },
  productQuantity: { fontSize: 14, color: Theme.colors.textSecondary },
  productPrice: { fontSize: 14, color: Theme.colors.textSecondary, marginTop: 2 },
  
  // Estilos para customizações
  customizations: {
    marginTop: 12,
    marginBottom: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  customizationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 6,
  },
  customizationGroup: {
    marginBottom: 8,
  },
  customizationGroupTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: 4,
  },
  customizationItem: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    marginLeft: 8,
    marginBottom: 2,
  },
  extraCost: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primary,
    marginTop: 6,
    textAlign: 'right',
  },
  
  productTotal: { alignItems: 'flex-end' },
  productTotalText: { fontSize: 16, fontWeight: '700', color: Theme.colors.primary },
  
  inputRow: { marginBottom: 20 },
  inputLabel: { fontSize: 16, fontWeight: '600', color: Theme.colors.text, marginBottom: 8 },
  currencyInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: 16,
  },
  currencySymbol: { fontSize: 16, color: Theme.colors.textSecondary, marginRight: 8 },
  currencyInput: { flex: 1, fontSize: 16, color: Theme.colors.text, paddingVertical: 12 },
  textAreaInput: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    fontSize: 16,
    color: Theme.colors.text,
    minHeight: 80,
  },
  
  totalsCard: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    padding: 20,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: { fontSize: 16, color: Theme.colors.text },
  totalValue: { fontSize: 16, fontWeight: '600', color: Theme.colors.text },
  discountValue: { color: '#ff4444' },
  finalTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 16,
    marginTop: 8,
    marginBottom: 0,
  },
  finalTotalLabel: { fontSize: 18, fontWeight: '700', color: Theme.colors.text },
  finalTotalValue: { fontSize: 20, fontWeight: '800', color: Theme.colors.primary },
  
  footer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    marginBottom: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: { backgroundColor: Theme.colors.backgroundSecondary },
});