import Header from '@/components/Header';
import ProgressSteps from '@/components/ProgressSteps';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useQuotation } from '@/contexts/QuotationContext';
import { useToast } from '@/hooks/useToast';
import { Address, Client } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Hook de debounce para busca
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default function Step1Screen() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    quotation,
    setClient,
    setSelectedAddressId,
    nextStep,
    canProceedToStep,
  } = useQuotation();

  // Estados locais
  const [clientQuery, setClientQuery] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [clientLoading, setClientLoading] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);

  // Aplicar debounce na busca
  const debouncedQuery = useDebounce(clientQuery, 300);

  // Buscar clientes quando a query mudar
  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setClients([]);
      return;
    }

    const searchClients = async () => {
      setClientLoading(true);
      try {
        console.log('Buscando clientes com query:', debouncedQuery);
        
        // Buscar por nome
        const { data: nameResults, error: nameError } = await supabase
          .from('clients')
          .select('id, name, whatsapp')
          .ilike('name', `%${debouncedQuery}%`)
          .order('name');
          
        if (nameError) throw nameError;
        
        // Buscar por whatsapp
        const { data: whatsappResults, error: whatsappError } = await supabase
          .from('clients')
          .select('id, name, whatsapp')
          .ilike('whatsapp', `%${debouncedQuery}%`)
          .order('name');
          
        if (whatsappError) throw whatsappError;
        
        // Combinar resultados e remover duplicatas
        const combinedResults = [...(nameResults || []), ...(whatsappResults || [])];
        const uniqueResults = combinedResults.filter((client, index, self) =>
          index === self.findIndex((c) => c.id === client.id)
        );
        
        console.log('Resultados encontrados:', uniqueResults.length);
        setClients(uniqueResults as Client[] || []);
      } catch (error) {
        console.error('Erro ao buscar clientes:', error);
        showToast({
          type: 'error',
          title: 'Erro',
          message: 'Não foi possível buscar os clientes',
        });
      } finally {
        setClientLoading(false);
      }
    };

    searchClients();
  }, [debouncedQuery]);

  // Carregar endereços quando um cliente for selecionado
  useEffect(() => {
    if (!quotation.client) {
      setAddresses([]);
      return;
    }

    const loadAddresses = async () => {
      try {
        console.log('Carregando endereços para o cliente:', quotation.client.id);
        const { data, error } = await supabase
          .from('client_addresses')
          .select('*')
          .eq('client_id', quotation.client.id)
          .order('is_primary', { ascending: false });

        if (error) throw error;
        console.log('Endereços encontrados:', data?.length || 0);
        setAddresses(data as Address[] || []);

        // Selecionar endereço padrão se não houver um selecionado
        if (!quotation.selectedAddressId) {
          const primaryAddress = data?.find(addr => addr.is_primary);
          if (primaryAddress) {
            console.log('Selecionando endereço principal:', primaryAddress.id);
            setSelectedAddressId(primaryAddress.id);
          } else if (data && data.length > 0) {
            console.log('Selecionando primeiro endereço:', data[0].id);
            setSelectedAddressId(data[0].id);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar endereços:', error);
        showToast({
          type: 'error',
          title: 'Erro',
          message: 'Não foi possível carregar os endereços',
        });
      }
    };

    loadAddresses();
  }, [quotation.client, quotation.selectedAddressId, setSelectedAddressId]);

  // Selecionar um cliente
  const handleSelectClient = useCallback((client: Client) => {
    setClient(client);
    setClientQuery('');
    setClients([]);
  }, [setClient]);

  // Avançar para o próximo passo
  const handleNext = useCallback(() => {
    if (canProceedToStep(2)) {
      nextStep();
      router.push('/budgets/steps/step2');
    } else {
      showToast({
        type: 'error',
        title: 'Erro',
        message: 'Selecione um cliente e um endereço para continuar',
      });
    }
  }, [canProceedToStep, nextStep, router, showToast]);

  // Formatar endereço para exibição
  const formatAddress = useCallback((address: any) => {
    return `${address.street}, ${address.number || 'S/N'}${address.complement ? ` - ${address.complement}` : ''}, ${address.neighborhood}, ${address.city}/${address.state}`;
  }, []);

  // Ir para tela de cadastro de cliente
  const handleNewClient = useCallback(() => {
    router.push('/clients/new');
  }, [router]);

  // Ir para tela de cadastro de endereço
  const handleNewAddress = useCallback(() => {
    if (!quotation.client) {
      showToast({
        type: 'error',
        title: 'Erro',
        message: 'Selecione um cliente primeiro',
      });
      return;
    }
    router.push(`/clients/address-new?client_id=${quotation.client.id}`);
  }, [quotation.client, router, showToast]);

  const progressSteps = [
    { title: 'Cliente', subtitle: 'Seleção', icon: 'person' as keyof typeof Ionicons.glyphMap },
    { title: 'Produtos', subtitle: 'Escolha', icon: 'cube' as keyof typeof Ionicons.glyphMap },
    { title: 'Resumo', subtitle: 'Finalização', icon: 'document-text' as keyof typeof Ionicons.glyphMap },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: Theme.colors.primary }}>
        <Header title="Orçamento - Cliente" showBackButton />
      </SafeAreaView>

      <ProgressSteps current={1} steps={progressSteps} />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cliente</Text>
          
          {quotation.client ? (
            // Cliente selecionado
            <View style={styles.selectedClientCard}>
              <View style={styles.clientInfo}>
                <Text style={styles.clientName}>{quotation.client.name}</Text>
                <Text style={styles.clientContact}>
                  {quotation.client.whatsapp || 'Sem contato'}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.changeButton}
                onPress={() => setClient(null)}
              >
                <Ionicons name="swap-horizontal" size={20} color={Theme.colors.primary} />
                <Text style={styles.changeButtonText}>Trocar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            // Busca de cliente
            <View>
              <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                  <Ionicons name="search" size={20} color={Theme.colors.textSecondary} style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar cliente por nome ou telefone"
                    placeholderTextColor={Theme.colors.textSecondary}
                    value={clientQuery}
                    onChangeText={setClientQuery}
                  />
                </View>
                <TouchableOpacity 
                  style={styles.addButton}
                  onPress={handleNewClient}
                >
                  <Ionicons name="person-add" size={20} color="#fff" />
                </TouchableOpacity>
              </View>

              {clientLoading ? (
                <ActivityIndicator size="small" color={Theme.colors.primary} style={styles.loader} />
              ) : clients.length > 0 ? (
                <FlatList
                  data={clients}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  renderItem={({ item }) => (
                    <TouchableOpacity 
                      style={styles.clientItem}
                      onPress={() => handleSelectClient(item)}
                    >
                      <Text style={styles.clientItemName}>{item.name}</Text>
                      <Text style={styles.clientItemContact}>
                        {item.whatsapp || 'Sem contato'}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              ) : debouncedQuery.trim().length >= 2 ? (
                <Text style={styles.noResults}>Nenhum cliente encontrado</Text>
              ) : null}
            </View>
          )}
        </View>

        {quotation.client && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Endereço</Text>
            
            {addresses.length > 0 ? (
              <View>
                {addresses.map((address) => (
                  <TouchableOpacity
                    key={address.id}
                    style={[
                      styles.addressItem,
                      quotation.selectedAddressId === address.id && styles.selectedAddressItem
                    ]}
                    onPress={() => setSelectedAddressId(address.id)}
                  >
                    <View style={styles.addressRadio}>
                      {quotation.selectedAddressId === address.id && (
                        <View style={styles.addressRadioSelected} />
                      )}
                    </View>
                    <View style={styles.addressContent}>
                      <Text style={styles.addressText}>{formatAddress(address)}</Text>
                      {address.is_primary && (
                        <View style={styles.primaryBadge}>
                          <Text style={styles.primaryBadgeText}>Principal</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text style={styles.noAddresses}>Nenhum endereço cadastrado</Text>
            )}

            <TouchableOpacity 
              style={styles.newAddressButton}
              onPress={handleNewAddress}
            >
              <Ionicons name="add" size={18} color={Theme.colors.secondary} />
              <Text style={styles.newAddressButtonText}>Cadastrar Novo Endereço</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[
            styles.nextButton,
            !canProceedToStep(2) && styles.nextButtonDisabled
          ]}
          onPress={handleNext}
          disabled={!canProceedToStep(2)}
        >
          <Text style={styles.nextButtonText}>Avançar</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text,
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: Theme.colors.text,
    fontSize: 16,
  },
  addButton: {
    backgroundColor: Theme.colors.primary,
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loader: {
    marginVertical: 16,
  },
  clientItem: {
    backgroundColor: Theme.colors.card,
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  clientItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  clientItemContact: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  noResults: {
    textAlign: 'center',
    color: Theme.colors.textSecondary,
    marginVertical: 16,
  },
  selectedClientCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  clientContact: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  changeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  changeButtonText: {
    color: Theme.colors.primary,
    marginLeft: 4,
    fontWeight: '500',
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
  },
  selectedAddressItem: {
    borderColor: Theme.colors.primary,
    borderWidth: 2,
  },
  addressRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Theme.colors.primary,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addressRadioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Theme.colors.primary,
  },
  addressContent: {
    flex: 1,
  },
  addressText: {
    fontSize: 14,
    color: Theme.colors.text,
    flexWrap: 'wrap',
  },
  primaryBadge: {
    backgroundColor: Theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  primaryBadgeText: {
    fontSize: 12,
    color: Theme.colors.primary,
    fontWeight: '500',
  },
  noAddresses: {
    textAlign: 'center',
    color: Theme.colors.textSecondary,
    marginVertical: 16,
  },
  newAddressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  newAddressButtonText: {
    color: Theme.colors.secondary,
    fontWeight: '500',
    marginLeft: 8,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  nextButton: {
    backgroundColor: Theme.colors.primary,
    borderRadius: 8,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: Theme.colors.disabled,
  },
  nextButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 8,
  },
});
