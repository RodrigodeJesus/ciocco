import AddressFormModal from '@/components/AddressFormModal';
import AddressSelector from '@/components/AddressSelector';
import ClientFormModal from '@/components/ClientFormModal';
import ClientSearchInput from '@/components/ClientSearchInput';
import ProgressSteps from '@/components/ProgressSteps';
import { QuotationContext } from '@/contexts/QuotationContext';
import { Theme } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useContext, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function QuotationStep1Screen() {
  const { quotation, setClient, setSelectedAddressId, nextStep } = useContext(QuotationContext);
  const [showClientModal, setShowClientModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(quotation.client);
  const router = useRouter();

  const handleClientSelect = (client: any) => {
    setSelectedClient(client);
    setClient(client);
  };

  const handleAddressSelect = (address: any) => {
    setSelectedAddressId(address.id);
  };

  const canProceed = selectedClient && quotation.selectedAddressId;

  const handleNext = () => {
    if (canProceed) {
      nextStep();
      router.push('/budgets/steps/step2');
    }
  };

  const steps = [
    {
      title: 'Cliente',
      subtitle: 'Selecionar cliente e endereço',
      icon: 'person-outline' as const,
    },
    {
      title: 'Produtos',
      subtitle: 'Adicionar produtos ao orçamento',
      icon: 'cube-outline' as const,
    },
    {
      title: 'Resumo',
      subtitle: 'Revisar e finalizar orçamento',
      icon: 'checkmark-outline' as const,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ProgressSteps steps={steps} currentStep={1} />
      
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>
          Passo 1: Selecionar Cliente
        </Text>

        <ClientSearchInput
          onSelectClient={handleClientSelect}
        />

        {selectedClient && (
          <View style={styles.addressSection}>
            <Text style={styles.sectionTitle}>
              Selecionar Endereço
            </Text>
            <AddressSelector
               clientId={selectedClient.id}
               onSelectAddress={handleAddressSelect}
             />
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.nextButton, !canProceed && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={!canProceed}
        >
          <Text style={styles.nextButtonText}>Avançar</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ClientFormModal
        visible={showClientModal}
        onClose={() => setShowClientModal(false)}
        onSuccess={(newClient) => {
          handleClientSelect(newClient);
          setShowClientModal(false);
        }}
      />

      <AddressFormModal
        visible={showAddressModal}
        clientId={selectedClient?.id}
        onClose={() => setShowAddressModal(false)}
        onSuccess={(newAddress) => {
          handleAddressSelect(newAddress);
          setShowAddressModal(false);
        }}
      />
    </SafeAreaView>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.text,
    marginBottom: 20,
  },
  addressSection: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text,
    marginBottom: 10,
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
