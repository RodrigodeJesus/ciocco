/**
 * Script para inserir dados de teste diretamente na tabela de orçamentos
 * Requer autenticação para contornar as políticas de segurança RLS
 */

const { createClient } = require('@supabase/supabase-js');
const readline = require('readline');

// Configurações do Supabase
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Interface para entrada de dados do usuário
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function pergunta(texto) {
  return new Promise((resolve) => {
    rl.question(texto, (resposta) => {
      resolve(resposta);
    });
  });
}

async function insertTestBudgets() {
  console.log('🔍 Inserindo orçamentos de teste...');
  
  try {
    // Autenticar usuário
    console.log('\n🔐 Autenticação necessária para contornar as políticas de segurança RLS');
    const email = await pergunta('Email: ');
    const password = await pergunta('Senha: ');
    
    console.log('\n🔑 Autenticando...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (authError) {
      console.error('❌ Erro de autenticação:', authError.message);
      rl.close();
      return;
    }
    
    console.log('✅ Autenticado com sucesso!');
    console.log(`👤 Usuário: ${authData.user.email}`);
    
    // 1. Verificar se já existem clientes
    console.log('\n👥 Verificando clientes existentes...');
    
    const { data: existingClients, error: clientsError } = await supabase
      .from('clients')
      .select('id, name')
      .limit(5);
    
    if (clientsError) {
      console.error('❌ Erro ao buscar clientes:', clientsError.message);
      return;
    }
    
    let clientId;
    
    if (existingClients && existingClients.length > 0) {
      console.log(`✅ Encontrados ${existingClients.length} clientes existentes.`);
      clientId = existingClients[0].id;
      console.log(`👤 Usando cliente: ${existingClients[0].name} (${clientId})`);
    } else {
      console.log('⚠️ Nenhum cliente encontrado. Criando um cliente de teste...');
      
      // Criar um cliente de teste
      const { data: newClient, error: newClientError } = await supabase
        .from('clients')
        .insert({
          name: 'Cliente Teste',
          whatsapp: '11999999999'
        })
        .select();
      
      if (newClientError) {
        console.error('❌ Erro ao criar cliente:', newClientError.message);
        return;
      }
      
      clientId = newClient[0].id;
      console.log(`✅ Cliente criado: ${newClient[0].name} (${clientId})`);
    }
    
    // 2. Inserir orçamentos de teste
    console.log('\n📝 Inserindo orçamentos de teste...');
    
    // Datas para os orçamentos
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    
    const budgetsToInsert = [
      {
        client_id: clientId,
        total_amount: 150.00,
        status: 'pendente',
        payment_status: 'pendente',
        delivery_date: '2023-12-25',
        delivery_time: '15:00',
        order_code: 'OC-TESTE-1',
        notes: 'Orçamento de teste 1',
        created_at: today.toISOString()
      },
      {
        client_id: clientId,
        total_amount: 250.00,
        status: 'aprovado',
        payment_status: 'pago',
        delivery_date: '2023-12-26',
        delivery_time: '16:00',
        order_code: 'OC-TESTE-2',
        notes: 'Orçamento de teste 2',
        created_at: yesterday.toISOString()
      },
      {
        client_id: clientId,
        total_amount: 350.00,
        status: 'finalizado',
        payment_status: 'pago',
        delivery_date: '2023-12-20',
        delivery_time: '14:00',
        order_code: 'OC-TESTE-3',
        notes: 'Orçamento de teste 3',
        created_at: lastWeek.toISOString()
      }
    ];
    
    // Tentar inserir diretamente na tabela
    const { data: insertedBudgets, error: insertError } = await supabase
      .from('budgets')
      .insert(budgetsToInsert)
      .select();
    
    if (insertError) {
      console.error('❌ Erro ao inserir orçamentos:', insertError.message);
      console.log('⚠️ Tentando inserir um por um...');
      
      // Tentar inserir um por um
      for (const budget of budgetsToInsert) {
        const { data, error } = await supabase
          .from('budgets')
          .insert(budget)
          .select();
        
        if (error) {
          console.error(`❌ Erro ao inserir orçamento ${budget.order_code}:`, error.message);
        } else {
          console.log(`✅ Orçamento inserido: ${budget.order_code}`);
        }
      }
    } else {
      console.log(`✅ ${insertedBudgets.length} orçamentos inseridos com sucesso!`);
    }
    
    // 3. Verificar se os orçamentos foram inseridos
    console.log('\n🔍 Verificando orçamentos inseridos...');
    
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('id, client_id, total_amount, status, payment_status, order_code')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (budgetsError) {
      console.error('❌ Erro ao buscar orçamentos:', budgetsError.message);
      return;
    }
    
    console.log(`✅ Encontrados ${budgets.length} orçamentos:`);
    budgets.forEach((b, i) => {
      console.log(`${i+1}. ${b.order_code || b.id} - R$ ${b.total_amount} - ${b.status}`);
    });
    
    console.log('\n🎉 Inserção de dados de teste concluída!');
    console.log('\n💡 Agora você pode testar a tela de orçamentos no app.');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  } finally {
    // Fechar a interface readline
    rl.close();
  }
}

// Executar a inserção
insertTestBudgets();