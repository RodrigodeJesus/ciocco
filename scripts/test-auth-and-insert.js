/**
 * Script para testar autenticação e inserir dados de exemplo
 */

const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

// Email e senha para autenticação
const EMAIL = 'admin@cioccoletti.com.br';
const PASSWORD = 'admin123';

async function testAuthAndInsert() {
  console.log('🔐 Testando autenticação e inserção de dados...');
  
  try {
    // Criar cliente do Supabase
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    // 1. Fazer login
    console.log(`🔑 Tentando login com ${EMAIL}...`);
    
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: EMAIL,
      password: PASSWORD
    });
    
    if (authError) {
      console.error('❌ Erro de autenticação:', authError.message);
      return;
    }
    
    console.log('✅ Login bem-sucedido!');
    console.log(`👤 Usuário: ${authData.user.email}`);
    
    // 2. Inserir um orçamento de teste
    console.log('\n📝 Inserindo orçamento de teste...');
    
    // Primeiro, criar um cliente
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .insert({
        name: 'Cliente Teste',
        whatsapp: '11999999999'
      })
      .select();
    
    if (clientError) {
      console.error('❌ Erro ao inserir cliente:', clientError.message);
      return;
    }
    
    console.log(`✅ Cliente criado: ${client[0].name}`);
    
    // Depois, criar um orçamento
    const today = new Date();
    
    const { data: budget, error: budgetError } = await supabase
      .from('budgets')
      .insert({
        client_id: client[0].id,
        total_amount: 100.00,
        status: 'pendente',
        payment_status: 'pendente',
        delivery_date: '2023-12-31',
        delivery_time: '15:00',
        order_code: 'OC-TESTE',
        notes: 'Orçamento de teste',
        created_at: today.toISOString()
      })
      .select();
    
    if (budgetError) {
      console.error('❌ Erro ao inserir orçamento:', budgetError.message);
      return;
    }
    
    console.log(`✅ Orçamento criado: ${budget[0].id}`);
    
    // 3. Verificar se o orçamento foi inserido
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('id, client_id, total_amount, status, clients:client_id ( name )')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (budgetsError) {
      console.error('❌ Erro ao buscar orçamentos:', budgetsError.message);
      return;
    }
    
    console.log('\n📋 Últimos orçamentos:');
    budgets.forEach((b, i) => {
      const clientName = b.clients?.name || 'Cliente não encontrado';
      console.log(`${i+1}. ${b.id} - ${clientName} - R$ ${b.total_amount} - ${b.status}`);
    });
    
    console.log('\n🎉 Teste concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  }
}

// Executar o teste
testAuthAndInsert();