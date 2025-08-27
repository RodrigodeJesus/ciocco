import Header from '@/components/Header';
import Toast from '@/components/Toast';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useQuotation } from '@/contexts/QuotationContext';
import { useToast } from '@/hooks/useToast';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Client { id: string; name: string; whatsapp?: string | null }
interface Address { id: string; street: string; house_number?: string | null; complement?: string | null; city?: string | null; state?: string | null; is_primary?: boolean }

interface ClientFormProps {
  onSuccess: (client: Client) => void;
  onCancel: () => void;
}

interface AddressFormProps {
  clientId: string;
  onSuccess: (address: Address) => void;
  onCancel: () => void;
}

function AddressForm({ clientId, onSuccess, onCancel }: AddressFormProps) {
  const [street, setStreet] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [cep, setCep] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const { showError } = useToast();

  const cepRef = useRef<TextInput>(null);
  const streetRef = useRef<TextInput>(null);
  const houseRef = useRef<TextInput>(null);
  const compRef = useRef<TextInput>(null);
  const neighRef = useRef<TextInput>(null);
  const cityRef = useRef<TextInput>(null);
  const stateRef = useRef<TextInput>(null);

  const fetchAddressByCep = async (cepValue: string) => {
    if (cepValue.length !== 8) return;
    try {
      setLoadingCep(true);
      const response = await fetch(`https://viacep.com.br/ws/${cepValue}/json/`);
      const data = await response.json();
      if (!data.erro) {
        setStreet(data.logradouro || '');
        setNeighborhood(data.bairro || '');
        setCity(data.localidade || '');
        setState(data.uf || '');
        setTimeout(() => houseRef.current?.focus(), 100);
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
    } finally {
      setLoadingCep(false);
    }
  };

  const handleCepChange = (text: string) => {
    const numericCep = text.replace(/\D/g, '');
    setCep(numericCep);
    if (numericCep.length === 8) fetchAddressByCep(numericCep);
  };

  const handleCepSubmit = () => {
    if (cep.length === 8) houseRef.current?.focus();
  };

  const handleSave = async () => {
    if (!street.trim()) {
      showError('Rua é obrigatória');
      return;
    }
    
    try {
      setSaving(true);
      
      // Verificar se já existe algum endereço para definir o primeiro como principal
      const { count } = await supabase
        .from('client_addresses')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId);
      const isFirst = !count || count === 0;

      const { data, error } = await supabase
        .from('client_addresses')
        .insert([{
          client_id: clientId,
          street: street.trim(),
          house_number: houseNumber.trim() || null,
          complement: complement.trim() || null,
          neighborhood: neighborhood.trim() || null,
          city: city.trim(),
          state: state.trim(),
          cep: cep.trim() || null,
          is_primary: isFirst,
        }])
        .select()
        .single();
        
      if (error) throw error;
      
      onSuccess(data as Address);
    } catch (error: any) {
      console.error('Erro ao salvar endereço:', error);
      showError(error.message || 'Erro ao salvar endereço');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.formScrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <Text style={styles.sectionTitle}>Novo Endereço</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>CEP</Text>
        <View style={styles.cepContainer}>
          <TextInput
            ref={cepRef}
            style={[styles.input, styles.cepInput]}
            value={cep}
            onChangeText={handleCepChange}
            placeholder="00000-000"
            placeholderTextColor={Theme.colors.textSecondary}
            keyboardType="numeric"
            maxLength={8}
            returnKeyType="next"
            onSubmitEditing={handleCepSubmit}
          />
          {loadingCep && (<ActivityIndicator size="small" color={Theme.colors.primary} style={styles.cepLoading} />)}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Rua *</Text>
        <TextInput 
          ref={streetRef} 
          style={styles.input} 
          value={street} 
          onChangeText={setStreet} 
          placeholder="Nome da rua"
          placeholderTextColor={Theme.colors.textSecondary}
          returnKeyType="next" 
          onSubmitEditing={() => houseRef.current?.focus()} 
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Número</Text>
          <TextInput 
            ref={houseRef} 
            style={styles.input} 
            value={houseNumber} 
            onChangeText={setHouseNumber} 
            placeholder="123"
            placeholderTextColor={Theme.colors.textSecondary}
            keyboardType="numeric" 
            returnKeyType="next" 
            onSubmitEditing={() => compRef.current?.focus()} 
          />
        </View>

        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Complemento</Text>
          <TextInput 
            ref={compRef} 
            style={styles.input} 
            value={complement} 
            onChangeText={setComplement} 
            placeholder="Apto 15, Bloco B"
            placeholderTextColor={Theme.colors.textSecondary}
            returnKeyType="next" 
            onSubmitEditing={() => neighRef.current?.focus()} 
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Bairro</Text>
        <TextInput 
          ref={neighRef} 
          style={styles.input} 
          value={neighborhood} 
          onChangeText={setNeighborhood} 
          placeholder="Nome do bairro"
          placeholderTextColor={Theme.colors.textSecondary}
          returnKeyType="next" 
          onSubmitEditing={() => cityRef.current?.focus()} 
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Cidade</Text>
          <TextInput 
            ref={cityRef} 
            style={styles.input} 
            value={city} 
            onChangeText={setCity} 
            placeholder="Nome da cidade"
            placeholderTextColor={Theme.colors.textSecondary}
            returnKeyType="next" 
            onSubmitEditing={() => stateRef.current?.focus()} 
          />
        </View>

        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Estado</Text>
          <TextInput 
            ref={stateRef} 
            style={styles.input} 
            value={state} 
            onChangeText={setState} 
            placeholder="UF"
            placeholderTextColor={Theme.colors.textSecondary}
            maxLength={2} 
            returnKeyType="done" 
          />
        </View>
      </View>

      <View style={styles.modalButtons}>
        <Button
          title="Cancelar"
          onPress={onCancel}
          variant="outline"
          size="medium"
          style={{ flex: 1 }}
        />
        <Button
          title={saving ? "Salvando..." : "Salvar"}
          onPress={handleSave}
          variant="primary"
          size="medium"
          style={{ flex: 1 }}
          disabled={saving}
        />
      </View>
    </ScrollView>
  );
}

function ClientForm({ onSuccess, onCancel }: ClientFormProps) {
  // Estados dos campos
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [observations, setObservations] = useState('');
  
  // Estados de controle
  const [saving, setSaving] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const { showError } = useToast();

  // Refs para navegação entre campos
  const nameRef = useRef<TextInput>(null);
  const whatsappRef = useRef<TextInput>(null);
  const cepRef = useRef<TextInput>(null);
  const streetRef = useRef<TextInput>(null);
  const houseNumberRef = useRef<TextInput>(null);
  const complementRef = useRef<TextInput>(null);
  const neighborhoodRef = useRef<TextInput>(null);
  const cityRef = useRef<TextInput>(null);
  const stateRef = useRef<TextInput>(null);
  const observationsRef = useRef<TextInput>(null);

  const fetchAddressByCep = async (cepValue: string) => {
    if (cepValue.length !== 8) return;
    try {
      setLoadingCep(true);
      const response = await fetch(`https://viacep.com.br/ws/${cepValue}/json/`);
      const data = await response.json();
      if (!data.erro) {
        setStreet(data.logradouro || '');
        setNeighborhood(data.bairro || '');
        setCity(data.localidade || '');
        setState(data.uf || '');
        setTimeout(() => {
          houseNumberRef.current?.focus();
        }, 100);
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
    } finally {
      setLoadingCep(false);
    }
  };

  const handleCepChange = (text: string) => {
    const numericCep = text.replace(/\D/g, '');
    setCep(numericCep);
    if (numericCep.length === 8) fetchAddressByCep(numericCep);
  };

  const handleCepSubmit = () => {
    if (cep.length === 8) houseNumberRef.current?.focus();
  };

  const validateForm = () => {
    if (!name.trim()) { showError('Nome é obrigatório'); return false; }
    if (!whatsapp.trim()) { showError('WhatsApp é obrigatório'); return false; }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    try {
      setSaving(true);
      
      // Insere cliente e retorna id
      const { data: client, error: insertClientError } = await supabase
        .from('clients')
        .insert([{ name: name.trim(), whatsapp: whatsapp.trim(), cep: cep.trim() || null, observations: observations.trim() || null }])
        .select('id, name, whatsapp')
        .single();
      if (insertClientError) throw insertClientError;

      // Insere endereço principal
      const { error: addrError } = await supabase
        .from('client_addresses')
        .insert([{ 
          client_id: client.id,
          street: street.trim(),
          house_number: houseNumber.trim() || null,
          complement: complement.trim() || null,
          neighborhood: neighborhood.trim() || null,
          city: city.trim(),
          state: state.trim(),
          cep: cep.trim() || null,
          is_primary: true,
        }]);
      if (addrError) throw addrError;

      onSuccess(client);
    } catch (error: any) {
      console.error('Erro ao cadastrar cliente:', error);
      showError(error.message || 'Erro ao cadastrar cliente');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.formScrollView} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <Text style={styles.sectionTitle}>Informações Pessoais</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Nome *</Text>
        <TextInput ref={nameRef} style={styles.input} value={name} onChangeText={setName} placeholder="Digite o nome completo" placeholderTextColor={Theme.colors.textSecondary} returnKeyType="next" onSubmitEditing={() => whatsappRef.current?.focus()} />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>WhatsApp *</Text>
        <TextInput ref={whatsappRef} style={styles.input} value={whatsapp} onChangeText={setWhatsapp} placeholder="(11) 99999-9999" placeholderTextColor={Theme.colors.textSecondary} keyboardType="phone-pad" returnKeyType="next" onSubmitEditing={() => cepRef.current?.focus()} />
      </View>

      <Text style={styles.sectionTitle}>Endereço</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>CEP</Text>
        <View style={styles.cepContainer}>
          <TextInput ref={cepRef} style={[styles.input, styles.cepInput]} value={cep} onChangeText={handleCepChange} placeholder="00000-000" placeholderTextColor={Theme.colors.textSecondary} keyboardType="numeric" maxLength={8} returnKeyType="next" onSubmitEditing={handleCepSubmit} />
          {loadingCep && (<ActivityIndicator size="small" color={Theme.colors.primary} style={styles.cepLoading} />)}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Rua</Text>
        <TextInput ref={streetRef} style={styles.input} value={street} onChangeText={setStreet} placeholder="Nome da rua" placeholderTextColor={Theme.colors.textSecondary} returnKeyType="next" onSubmitEditing={() => houseNumberRef.current?.focus()} />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Número</Text>
          <TextInput ref={houseNumberRef} style={styles.input} value={houseNumber} onChangeText={setHouseNumber} placeholder="123" placeholderTextColor={Theme.colors.textSecondary} keyboardType="numeric" returnKeyType="next" onSubmitEditing={() => complementRef.current?.focus()} />
        </View>

        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Complemento</Text>
          <TextInput ref={complementRef} style={styles.input} value={complement} onChangeText={setComplement} placeholder="Apto 15, Bloco B" placeholderTextColor={Theme.colors.textSecondary} returnKeyType="next" onSubmitEditing={() => neighborhoodRef.current?.focus()} />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Bairro</Text>
        <TextInput ref={neighborhoodRef} style={styles.input} value={neighborhood} onChangeText={setNeighborhood} placeholder="Nome do bairro" placeholderTextColor={Theme.colors.textSecondary} returnKeyType="next" onSubmitEditing={() => cityRef.current?.focus()} />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Cidade</Text>
          <TextInput ref={cityRef} style={styles.input} value={city} onChangeText={setCity} placeholder="Nome da cidade" placeholderTextColor={Theme.colors.textSecondary} returnKeyType="next" onSubmitEditing={() => stateRef.current?.focus()} />
        </View>

        <View style={[styles.inputGroup, styles.halfWidth]}>
          <Text style={styles.label}>Estado</Text>
          <TextInput ref={stateRef} style={styles.input} value={state} onChangeText={setState} placeholder="UF" placeholderTextColor={Theme.colors.textSecondary} maxLength={2} returnKeyType="next" onSubmitEditing={() => observationsRef.current?.focus()} />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Observações</Text>
        <TextInput ref={observationsRef} style={[styles.input, styles.textArea]} value={observations} onChangeText={setObservations} placeholder="Observações sobre o cliente..." placeholderTextColor={Theme.colors.textSecondary} multiline numberOfLines={4} textAlignVertical="top" returnKeyType="done" onSubmitEditing={handleSave} />
      </View>

      <View style={styles.modalButtons}>
        <Button
          title="Cancelar"
          onPress={onCancel}
          variant="outline"
          size="medium"
          style={{ flex: 1 }}
        />
        <Button
          title={saving ? "Salvando..." : "Salvar"}
          onPress={handleSave}
          variant="primary"
          size="medium"
          style={{ flex: 1 }}
          disabled={saving}
        />
      </View>
    </ScrollView>
  );
}

export default function QuotationStep1Screen() {
  const router = useRouter();
  const { toast, hideToast, showError, showSuccess } = useToast();
  const { client, selectedAddressId, setClient, setAddress, setStep } = useQuotation();

  const [clientQuery, setClientQuery] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [clientLoading, setClientLoading] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(client);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressIdState, setSelectedAddressIdState] = useState<string | null>(selectedAddressId);

  const [newClientModalVisible, setNewClientModalVisible] = useState(false);
  const [newAddressModalVisible, setNewAddressModalVisible] = useState(false);

  const searchClients = useCallback(async (q: string) => {
    setClientLoading(true);
    try {
      console.log('Buscando clientes com query:', q);
      const { data, error } = await supabase
        .from('clients')
        .select('id, name, whatsapp')
        .or(`name.ilike.%${q}%,whatsapp.ilike.%${q}%`)
        .order('name');
      
      if (error) {
        console.error('Erro na busca de clientes:', error);
        return;
      }
      
      console.log('Clientes encontrados:', data?.length || 0);
      setClients((data as any) || []);
    } catch (err) {
      console.error('Exceção na busca de clientes:', err);
    } finally { 
      setClientLoading(false); 
    }
  }, []);

  // Debounce para busca de clientes
  useEffect(() => {
    const q = clientQuery.trim();
    if (q.length === 0) { setClients([]); return; }
    
    const timer = setTimeout(() => {
      searchClients(q);
    }, 300); // 300ms debounce
    
    return () => clearTimeout(timer);
  }, [clientQuery, searchClients]);

  // Buscar endereços do cliente
  useEffect(() => {
    (async () => {
      if (!selectedClient) { 
        setAddresses([]); 
        setSelectedAddressIdState(null); 
        return; 
      }
      
      const { data } = await supabase
        .from('client_addresses')
        .select('*')
        .eq('client_id', selectedClient.id)
        .order('is_primary', { ascending: false });
      
      setAddresses((data as any) || []);
      
      // Selecionar endereço principal ou o primeiro da lista
      const primary = (data || []).find((a: any) => a.is_primary);
      setSelectedAddressIdState(primary?.id || (data && data[0]?.id) || null);
    })();
  }, [selectedClient]);

  // Sincronizar estado local com o contexto
  useEffect(() => {
    if (client) {
      setSelectedClient(client);
    }
  }, [client]);

  const handleClientSelect = (client: Client) => {
    setSelectedClient(client);
    setClientQuery(''); // Limpar a busca
    setClients([]); // Limpar resultados
  };

  const handleAddressSelect = (addressId: string) => {
    setSelectedAddressIdState(addressId);
  };

  const handleNewClientSuccess = (newClient: Client) => {
    setNewClientModalVisible(false);
    setSelectedClient(newClient);
    setClientQuery(newClient.name); // Preencher campo de busca com o novo cliente
    showSuccess('Cliente cadastrado com sucesso!');
  };

  const handleNewAddressSuccess = (newAddress: Address) => {
    setNewAddressModalVisible(false);
    
    // Adicionar o novo endereço à lista e selecioná-lo
    if (newAddress) {
      setAddresses(prev => [newAddress, ...prev]);
      setSelectedAddressIdState(newAddress.id);
    } else {
      // Caso de fallback, recarregar endereços
      if (selectedClient) {
        (async () => {
          const { data } = await supabase
            .from('client_addresses')
            .select('*')
            .eq('client_id', selectedClient.id)
            .order('is_primary', { ascending: false });
          
          setAddresses((data as any) || []);
          
          // Selecionar o novo endereço (último cadastrado)
          if (data && data.length > 0) {
            setSelectedAddressIdState(data[0].id);
          }
        })();
      }
    }
    
    showSuccess('Endereço cadastrado com sucesso!');
  };

  const handleNext = () => {
    if (!selectedClient || !selectedAddressIdState) {
      showError('Selecione um cliente e um endereço para continuar');
      return;
    }

    // Salvar no contexto
    setClient({ ...selectedClient, addresses });
    setAddress(selectedAddressIdState);
    setStep(2);
    
    // Navegar para o próximo passo
    router.push('/budgets/steps/step2');
  };

  const AddressDisplay = ({ a }: { a: Address }) => (
    <Text style={styles.addrText}>
      {`${a.street || ''}, ${a.house_number || ''} ${a.complement ? ' - ' + a.complement : ''} - ${a.city || ''}/${a.state || ''}`}
    </Text>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#000' }}>
        <Header title="Orçamento - Passo 1/3" showBackButton onBackPress={() => router.back()} />
      </SafeAreaView>
      
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Selecione o Cliente</Text>
          
          {selectedClient ? (
            <View style={styles.selectedBox}>
              <Text style={styles.clientName}>{selectedClient.name}</Text>
              {selectedClient.whatsapp ? <Text style={styles.clientSub}>{selectedClient.whatsapp}</Text> : null}
              <TouchableOpacity style={styles.changeBtn} onPress={() => setSelectedClient(null)}>
                <Ionicons name="swap-horizontal" size={18} color={Theme.colors.primary} />
                <Text style={styles.changeBtnText}>Trocar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.searchContainer}>
              <View style={styles.searchRow}>
                <Ionicons name="search" size={18} color={Theme.colors.textSecondary} style={{ marginRight: 6 }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar cliente por nome/telefone/email"
                  placeholderTextColor={Theme.colors.textSecondary}
                  value={clientQuery}
                  onChangeText={(text) => {
                    console.log('Texto digitado:', text);
                    setClientQuery(text);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {clientLoading && (
                  <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginLeft: 8 }} />
                )}
                <TouchableOpacity 
                  style={styles.addInline} 
                  onPress={() => setNewClientModalVisible(true)}
                >
                  <Ionicons name="person-add" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
              
              {clients.length > 0 && (
                <FlatList
                  data={clients}
                  keyExtractor={(item) => item.id}
                  style={styles.clientsList}
                  renderItem={({ item }) => (
                    <TouchableOpacity 
                      style={styles.clientRow} 
                      onPress={() => handleClientSelect(item)}
                    >
                      <Text style={styles.clientName}>{item.name}</Text>
                      {item.whatsapp ? <Text style={styles.clientSub}>{item.whatsapp}</Text> : null}
                    </TouchableOpacity>
                  )}
                />
              )}
            </View>
          )}

          <Text style={styles.sectionTitle}>Selecione o Endereço</Text>
          
          {selectedClient ? (
            <View>
              {addresses.length > 0 ? (
                <FlatList
                  data={addresses}
                  keyExtractor={(item) => item.id}
                  style={styles.addressList}
                  renderItem={({ item }) => (
                    <TouchableOpacity 
                      style={[
                        styles.addrRow, 
                        selectedAddressIdState === item.id && styles.addrRowActive
                      ]} 
                      onPress={() => handleAddressSelect(item.id)}
                    >
                      <View style={styles.radioContainer}>
                        <View style={[
                          styles.radioOuter, 
                          selectedAddressIdState === item.id && styles.radioOuterActive
                        ]}>
                          {selectedAddressIdState === item.id && (
                            <View style={styles.radioInner} />
                          )}
                        </View>
                      </View>
                      <View style={styles.addressContent}>
                        <AddressDisplay a={item} />
                        {item.is_primary && (
                          <Text style={styles.primaryBadge}>Principal</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  )}
                />
              ) : (
                <Text style={styles.emptyText}>Nenhum endereço cadastrado</Text>
              )}
              
              <TouchableOpacity 
                style={styles.addAddressBtn} 
                onPress={() => setNewAddressModalVisible(true)}
              >
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={styles.addAddressText}>Cadastrar Novo Endereço</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.emptyText}>Selecione um cliente primeiro</Text>
          )}

          <View style={styles.footer}>
            <Button
              title="Avançar"
              onPress={handleNext}
              disabled={!selectedClient || !selectedAddressIdState}
              variant="primary"
              size="large"
              style={styles.nextButton}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Modal de Novo Cliente */}
      <Modal
        visible={newClientModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setNewClientModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Cliente</Text>
              <TouchableOpacity onPress={() => setNewClientModalVisible(false)}>
                <Ionicons name="close" size={24} color={Theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ClientForm 
              onSuccess={handleNewClientSuccess}
              onCancel={() => setNewClientModalVisible(false)}
            />
          </View>
        </View>
      </Modal>

      {/* Modal de Novo Endereço */}
      <Modal
        visible={newAddressModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setNewAddressModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Endereço</Text>
              <TouchableOpacity onPress={() => setNewAddressModalVisible(false)}>
                <Ionicons name="close" size={24} color={Theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedClient ? (
              <AddressForm 
                clientId={selectedClient.id}
                onSuccess={handleNewAddressSuccess}
                onCancel={() => setNewAddressModalVisible(false)}
              />
            ) : (
              <Text style={styles.modalText}>
                Selecione um cliente antes de adicionar um endereço.
              </Text>
            )}
          </View>
        </View>
      </Modal>

      <Toast visible={toast.visible} message={toast.message} type={toast.type} onHide={hideToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: Theme.colors.background 
  },
  content: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: { 
    color: Theme.colors.text, 
    fontWeight: '700', 
    fontSize: 18,
    marginTop: 16, 
    marginBottom: 12 
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 1, 
    borderColor: Theme.colors.border, 
    borderRadius: 12, 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    backgroundColor: Theme.colors.backgroundSecondary 
  },
  searchInput: { 
    flex: 1, 
    color: Theme.colors.text,
    height: 40,
    padding: 8,
    fontSize: 16
  },
  addInline: { 
    marginLeft: 8, 
    backgroundColor: Theme.colors.primary, 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  clientsList: {
    maxHeight: 200,
    marginTop: 8,
  },
  clientRow: { 
    padding: 12, 
    borderRadius: 8, 
    borderWidth: 1, 
    borderColor: Theme.colors.border, 
    backgroundColor: '#fff', 
    marginTop: 6 
  },
  clientName: { 
    color: Theme.colors.text, 
    fontWeight: '700' 
  },
  clientSub: { 
    color: Theme.colors.textSecondary 
  },
  selectedBox: { 
    padding: 12, 
    borderRadius: 12, 
    backgroundColor: '#fff', 
    borderWidth: 1, 
    borderColor: Theme.colors.border,
    marginBottom: 16,
  },
  changeBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    marginTop: 8 
  },
  changeBtnText: { 
    color: Theme.colors.primary, 
    fontWeight: '700' 
  },
  addressList: {
    maxHeight: 250,
    marginBottom: 16,
  },
  addrRow: { 
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12, 
    borderRadius: 8, 
    borderWidth: 1, 
    borderColor: Theme.colors.border, 
    backgroundColor: '#fff', 
    marginTop: 6 
  },
  addrRowActive: { 
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primaryLight,
  },
  radioContainer: {
    marginRight: 12,
  },
  radioOuter: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: Theme.colors.primary,
  },
  radioInner: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: Theme.colors.primary,
  },
  addressContent: {
    flex: 1,
  },
  addrText: { 
    color: Theme.colors.text 
  },
  primaryBadge: {
    color: Theme.colors.primary,
    fontWeight: '600',
    fontSize: 12,
    marginTop: 4,
  },
  addAddressBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    backgroundColor: Theme.colors.primary, 
    paddingVertical: 10, 
    paddingHorizontal: 12, 
    borderRadius: 10, 
    alignSelf: 'flex-start' 
  },
  addAddressText: { 
    color: '#fff', 
    fontWeight: '700' 
  },
  emptyText: {
    color: Theme.colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: 16,
  },
  footer: {
    marginTop: 'auto',
    paddingVertical: 16,
  },
  nextButton: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    backgroundColor: Theme.colors.background,
    borderRadius: 12,
    padding: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  modalText: {
    color: Theme.colors.textSecondary,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
});