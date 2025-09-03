/**
 * Script para inserir dados de exemplo para testar a lista de orçamentos
 */

const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function createSampleData() {
  console.log('🎯 Criando dados de exemplo...');
  
  try {
    // 1. Inserir clientes de exemplo
    console.log('👥 Inserindo clientes...');
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .insert([
        {
          name: 'THA',
          whatsapp: '83989989989'
        },
        {
          name: 'Roberta',
          whatsapp: '11965303362'
        },
        {
          name: 'João Silva',
          whatsapp: '11987654321'
        }
      ])
      .select();

    if (clientsError) {
      console.error('❌ Erro ao inserir clientes:', clientsError.message);
      return;
    }

    console.log(`✅ ${clients.length} clientes inseridos`);

    // 2. Inserir produtos de exemplo
    console.log('📦 Inserindo produtos...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .insert([
        {
          name: 'Bolo de Chocolate 1kg',
          category: 'bolo',
          type: 'kg',
          base_price: 45.00,
          attributes: { sabor: 'chocolate', cobertura: 'brigadeiro' },
          active: true
        },
        {
          name: 'Brigadeiro Gourmet',
          category: 'doce',
          type: 'unidade',
          base_price: 3.50,
          attributes: { sabor: 'tradicional' },
          active: true
        },
        {
          name: 'Coxinha de Frango',
          category: 'outro',
          type: 'unidade',
          base_price: 2.80,
          attributes: { tipo: 'frita' },
          active: true
        }
      ])
      .select();

    if (productsError) {
      console.error('❌ Erro ao inserir produtos:', productsError.message);
      return;
    }

    console.log(`✅ ${products.length} produtos inseridos`);

    // 3. Inserir orçamentos de exemplo
    console.log('📋 Inserindo orçamentos...');
    
    // Criar orçamentos com diferentes status e datas
    const today = new Date();
    const oneDayAgo = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000);
    
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .insert([
        {
          client_id: clients[0].id,
          total_amount: 419.00,
          status: 'pendente',
          payment_status: 'pago',
          delivery_date: '2025-08-30',
          delivery_time: '18:45',
          order_code: 'OC290825002',
          notes: 'Entrega no final da tarde',
          created_at: today.toISOString()
        },
        {
          client_id: clients[1].id,
          total_amount: 215.00,
          status: 'pendente',
          payment_status: 'pendente',
          delivery_date: '2025-08-31',
          delivery_time: '14:00',
          order_code: 'OC290825001',
          notes: 'Cliente preferencial',
          created_at: oneDayAgo.toISOString()
        },
        {
          client_id: clients[2].id,
          total_amount: 125.50,
          status: 'aprovado',
          payment_status: 'pendente',
          delivery_date: '2025-09-01',
          delivery_time: '16:30',
          order_code: 'OC270825003',
          notes: 'Bolo personalizado',
          created_at: threeDaysAgo.toISOString()
        }
      ])
      .select();

    if (budgetsError) {
      console.error('❌ Erro ao inserir orçamentos:', budgetsError.message);
      return;
    }

    console.log(`✅ ${budgets.length} orçamentos inseridos`);

    // 4. Inserir itens dos orçamentos
    console.log('📝 Inserindo itens dos orçamentos...');
    
    const budgetItems = [];
    
    // Itens para o primeiro orçamento (THA - R$ 419,00)
    budgetItems.push(
      {
        budget_id: budgets[0].id,
        product_id: products[0].id,
        quantity: 8.0,
        unit_price: 45.00,
        total_price: 360.00,
        attributes: { sabor: 'chocolate', peso: '8kg' }
      },
      {
        budget_id: budgets[0].id,
        product_id: products[1].id,
        quantity: 20.0,
        unit_price: 3.50,
        total_price: 70.00,
        attributes: { sabor: 'tradicional' }
      }
    );
    
    // Itens para o segundo orçamento (Roberta - R$ 215,00)
    budgetItems.push(
      {
        budget_id: budgets[1].id,
        product_id: products[0].id,
        quantity: 4.0,
        unit_price: 45.00,
        total_price: 180.00,
        attributes: { sabor: 'morango', peso: '4kg' }
      },
      {
        budget_id: budgets[1].id,
        product_id: products[2].id,
        quantity: 15.0,
        unit_price: 2.80,
        total_price: 42.00,
        attributes: { tipo: 'frita' }
      }
    );
    
    // Itens para o terceiro orçamento (João - R$ 125,50)
    budgetItems.push(
      {
        budget_id: budgets[2].id,
        product_id: products[0].id,
        quantity: 2.5,
        unit_price: 45.00,
        total_price: 112.50,
        attributes: { sabor: 'baunilha', peso: '2.5kg' }
      },
      {
        budget_id: budgets[2].id,
        product_id: products[1].id,
        quantity: 5.0,
        unit_price: 3.50,
        total_price: 17.50,
        attributes: { sabor: 'beijinho' }
      }
    );

    const { data: items, error: itemsError } = await supabase
      .from('budget_items')
      .insert(budgetItems)
      .select();

    if (itemsError) {
      console.error('❌ Erro ao inserir itens:', itemsError.message);
      return;
    }

    console.log(`✅ ${items.length} itens inseridos`);

    console.log('\n🎉 Dados de exemplo criados com sucesso!');
    console.log('\n📱 Agora você pode testar a lista de orçamentos no app.');
    console.log('\n📋 Orçamentos criados:');
    console.log('• OC290825002 - THA - R$ 419,00 - PAGO');
    console.log('• OC290825001 - Roberta - R$ 215,00 - Pendente');
    console.log('• OC270825003 - João Silva - R$ 125,50 - Aprovado');

  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  }
}

// Executar a criação de dados
createSampleData();