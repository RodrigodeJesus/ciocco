/**
 * Script para testar a busca de orçamentos no banco de dados
 */

const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase (mesmo do config/supabase.ts)
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testBudgetSearch() {
  console.log('🔍 Testando busca de orçamentos no Supabase...');
  
  try {
    // 1. Verificar se a tabela budgets existe e tem dados
    const { count, error: countError } = await supabase
      .from('budgets')
      .select('*', { count: 'exact', head: true });
      
    if (countError) {
      console.error('❌ Erro ao acessar tabela de orçamentos:', countError.message);
      return;
    }
    
    console.log(`✅ Tabela de orçamentos acessível. Total de registros: ${count}`);
    
    if (count === 0) {
      console.log('⚠️ Não há orçamentos cadastrados no banco de dados.');
      console.log('💡 Execute o script create-sample-budgets.js para criar dados de exemplo.');
      return;
    }
    
    // 2. Testar a busca que é usada na tela de orçamentos
    console.log('\n📋 Testando a consulta usada na tela de orçamentos:');
    
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('id, client_id, total_amount, status, payment_status, created_at, delivery_date, delivery_time, order_code, clients:client_id ( id, name, whatsapp )')
      .order('created_at', { ascending: false });
      
    if (budgetsError) {
      console.error('❌ Erro na consulta principal:', budgetsError.message);
      return;
    }
    
    console.log(`✅ Consulta principal retornou ${budgets.length} orçamentos`);
    
    // 3. Verificar se os dados dos clientes estão sendo retornados corretamente
    const budgetsWithClients = budgets.filter(b => b.clients !== null);
    console.log(`📊 Orçamentos com dados de cliente: ${budgetsWithClients.length} de ${budgets.length}`);
    
    if (budgetsWithClients.length < budgets.length) {
      console.log('⚠️ Alguns orçamentos não têm dados de cliente associados!');
      
      // Verificar se os client_ids existem na tabela de clientes
      const missingClientIds = budgets
        .filter(b => b.clients === null)
        .map(b => b.client_id);
      
      console.log(`🔍 Verificando ${missingClientIds.length} IDs de clientes ausentes...`);
      
      const { data: foundClients } = await supabase
        .from('clients')
        .select('id')
        .in('id', missingClientIds);
      
      console.log(`🔍 Encontrados ${foundClients?.length || 0} de ${missingClientIds.length} clientes`);
      
      if (foundClients?.length !== missingClientIds.length) {
        console.log('❌ Há referências a clientes que não existem no banco!');
      }
    }
    
    // 4. Mostrar alguns orçamentos de exemplo
    console.log('\n📝 Primeiros 3 orçamentos encontrados:');
    budgets.slice(0, 3).forEach((budget, index) => {
      const clientName = budget.clients?.name || 'Cliente não encontrado';
      const orderCode = budget.order_code || `OC${budget.id.slice(0, 8)}`;
      const value = new Intl.NumberFormat('pt-BR', { 
        style: 'currency', 
        currency: 'BRL' 
      }).format(Number(budget.total_amount || 0));
      
      console.log(`${index + 1}. ${orderCode} - ${clientName} - ${value} - ${budget.status}`);
    });
    
    // 5. Testar a busca por termo
    if (budgetsWithClients.length > 0) {
      const sampleClient = budgetsWithClients[0].clients;
      const searchTerm = sampleClient.name.split(' ')[0]; // Primeira palavra do nome
      
      console.log(`\n🔍 Testando busca pelo termo: "${searchTerm}"`);
      
      // Buscar clientes com o termo
      const { data: foundClients } = await supabase
        .from('clients')
        .select('id')
        .ilike('name', `%${searchTerm}%`);
      
      if (foundClients && foundClients.length > 0) {
        console.log(`✅ Encontrados ${foundClients.length} clientes com o termo "${searchTerm}"`);
        
        // Buscar orçamentos desses clientes
        const clientIds = foundClients.map(c => c.id);
        const { data: matchingBudgets, error: searchError } = await supabase
          .from('budgets')
          .select('id, clients:client_id ( name )')
          .in('client_id', clientIds);
        
        if (searchError) {
          console.error('❌ Erro na busca por clientes:', searchError.message);
        } else {
          console.log(`✅ Encontrados ${matchingBudgets.length} orçamentos para clientes com o termo "${searchTerm}"`);
        }
      } else {
        console.log(`⚠️ Nenhum cliente encontrado com o termo "${searchTerm}"`);
      }
    }
    
    console.log('\n🎉 Teste de busca concluído!');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  }
}

// Executar o teste
testBudgetSearch();