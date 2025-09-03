import React, { createContext, useContext, useState } from 'react';
import { BudgetItemDraft, Client, QuotationState } from '../types';

interface QuotationContextType {
  // Estado atual
  quotation: QuotationState;
  
  // Ações de navegação
  currentStep: number;
  setCurrentStep: (step: number) => void;
  nextStep: () => void;
  previousStep: () => void;
  canProceedToStep: (step: number) => boolean;
  
  // Ações de cliente
  setClient: (client: Client | null) => void;
  setSelectedAddressId: (id: string | null) => void;
  setDeliveryDate: (date: string | null) => void;
  setDeliveryTime: (time: string | null) => void;
  
  // Ações de produtos
  addItem: (item: BudgetItemDraft) => void;
  removeItem: (index: number) => void;
  updateItem: (index: number, item: BudgetItemDraft) => void;
  clearItems: () => void;
  
  // Ações de valores
  setDiscount: (discount: number) => void;
  setDeliveryFee: (fee: number) => void;
  setNotes: (notes: string) => void;
  
  // Cálculos
  getSubtotal: () => number;
  getTotalDiscount: () => number;
  getTotalDeliveryFee: () => number;
  getTotal: () => number;
  getItemCount: () => number;
  
  // Reset
  clearQuotation: () => void;
  resetToStep: (step: number) => void;
}

const QuotationContext = createContext<QuotationContextType | undefined>(undefined);

export const QuotationProvider = ({ children }: { children: React.ReactNode }) => {
  const [quotation, setQuotation] = useState<QuotationState>({
    currentStep: 1,
    client: null,
    selectedAddressId: null,
    deliveryDate: null,
    deliveryTime: null,
    items: [],
    discount: 0,
    deliveryFee: 0,
    notes: '',
  });

  // Navegação
  const setCurrentStep = (step: number) => {
    setQuotation(prev => ({ ...prev, currentStep: step }));
  };

  const nextStep = () => {
    const next = Math.min(quotation.currentStep + 1, 3);
    setCurrentStep(next);
  };

  const previousStep = () => {
    const prev = Math.max(quotation.currentStep - 1, 1);
    setCurrentStep(prev);
  };

  const canProceedToStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return true;
      case 2:
        return !!quotation.client && !!quotation.selectedAddressId && !!quotation.deliveryDate && !!quotation.deliveryTime;
      case 3:
        return !!quotation.client && !!quotation.selectedAddressId && !!quotation.deliveryDate && !!quotation.deliveryTime && quotation.items.length > 0;
      default:
        return false;
    }
  };

  // Cliente
  const setClient = (client: Client | null) => {
    setQuotation(prev => ({ 
      ...prev, 
      client, 
      selectedAddressId: client ? null : prev.selectedAddressId 
    }));
  };

  const setSelectedAddressId = (id: string | null) => {
    setQuotation(prev => ({ ...prev, selectedAddressId: id }));
  };

  const setDeliveryDate = (date: string | null) => {
    setQuotation(prev => ({ ...prev, deliveryDate: date }));
  };

  const setDeliveryTime = (time: string | null) => {
    setQuotation(prev => ({ ...prev, deliveryTime: time }));
  };

  // Produtos
  const addItem = (item: BudgetItemDraft) => {
    setQuotation(prev => ({ 
      ...prev, 
      items: [...prev.items, item] 
    }));
  };

  const removeItem = (index: number) => {
    setQuotation(prev => ({ 
      ...prev, 
      items: prev.items.filter((_, i) => i !== index) 
    }));
  };

  const updateItem = (index: number, item: BudgetItemDraft) => {
    setQuotation(prev => ({
      ...prev,
      items: prev.items.map((existing, i) => i === index ? item : existing)
    }));
  };

  const clearItems = () => {
    setQuotation(prev => ({ ...prev, items: [] }));
  };

  // Valores
  const setDiscount = (discount: number) => {
    setQuotation(prev => ({ ...prev, discount }));
  };

  const setDeliveryFee = (deliveryFee: number) => {
    setQuotation(prev => ({ ...prev, deliveryFee }));
  };

  const setNotes = (notes: string) => {
    setQuotation(prev => ({ ...prev, notes }));
  };

  // Cálculos
  const getSubtotal = () => quotation.items.reduce((sum, item) => sum + item.totalPrice, 0);
  const getTotalDiscount = () => quotation.discount;
  const getTotalDeliveryFee = () => quotation.deliveryFee;
  const getTotal = () => getSubtotal() - getTotalDiscount() + getTotalDeliveryFee();
  const getItemCount = () => quotation.items.length;

  // Reset
  const clearQuotation = () => {
    setQuotation({
      currentStep: 1,
      client: null,
      selectedAddressId: null,
      deliveryDate: null,
      deliveryTime: null,
      items: [],
      discount: 0,
      deliveryFee: 0,
      notes: '',
    });
  };

  const resetToStep = (step: number) => {
    if (step === 1) {
      setQuotation(prev => ({
        ...prev,
        currentStep: 1,
        client: null,
        selectedAddressId: null,
        deliveryDate: null,
        deliveryTime: null,
        items: [],
        discount: 0,
        deliveryFee: 0,
        notes: '',
      }));
    } else if (step === 2) {
      setQuotation(prev => ({
        ...prev,
        currentStep: 2,
        items: [],
        discount: 0,
        deliveryFee: 0,
        notes: '',
      }));
    }
  };

  return (
    <QuotationContext.Provider value={{
      quotation,
      currentStep: quotation.currentStep,
      setCurrentStep,
      nextStep,
      previousStep,
      canProceedToStep,
      setClient,
      setSelectedAddressId,
      setDeliveryDate,
      setDeliveryTime,
      addItem,
      removeItem,
      updateItem,
      clearItems,
      setDiscount,
      setDeliveryFee,
      setNotes,
      getSubtotal,
      getTotalDiscount,
      getTotalDeliveryFee,
      getTotal,
      getItemCount,
      clearQuotation,
      resetToStep,
    }}>
      {children}
    </QuotationContext.Provider>
  );
};

export const useQuotation = () => {
  const context = useContext(QuotationContext);
  if (!context) throw new Error('useQuotation must be used within QuotationProvider');
  return context;
};