/**
 * Script para verificar e corrigir a busca de orçamentos
 */

const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function fixBudgetSearch() {
  console.log('🔍 Verificando e corrigindo a busca de orçamentos...');
  
  try {
    // 1. Verificar se há dados na tabela budgets
    console.log('\n📊 Verificando dados na tabela budgets...');
    
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('id, client_id, total_amount, status, payment_status, created_at, delivery_date, delivery_time, order_code');
    
    if (budgetsError) {
      console.error('❌ Erro ao buscar orçamentos:', budgetsError.message);
      return;
    }
    
    console.log(`✅ Encontrados ${budgets.length} orçamentos no banco de dados.`);
    
    if (budgets.length === 0) {
      console.log('⚠️ Não há orçamentos cadastrados no banco de dados.');
      return;
    }
    
    // 2. Verificar se a consulta com join está funcionando
    console.log('\n🔄 Testando consulta com join de clientes...');
    
    const { data: budgetsWithClients, error: joinError } = await supabase
      .from('budgets')
      .select('id, client_id, total_amount, status, payment_status, created_at, delivery_date, delivery_time, order_code, clients:client_id ( id, name, whatsapp )');
    
    if (joinError) {
      console.error('❌ Erro na consulta com join:', joinError.message);
      return;
    }
    
    console.log(`✅ Consulta com join retornou ${budgetsWithClients.length} orçamentos.`);
    
    // 3. Verificar se os clientes estão sendo retornados corretamente
    const budgetsWithValidClients = budgetsWithClients.filter(b => b.clients !== null);
    console.log(`📊 Orçamentos com dados de cliente: ${budgetsWithValidClients.length} de ${budgetsWithClients.length}`);
    
    if (budgetsWithValidClients.length < budgetsWithClients.length) {
      console.log('⚠️ Alguns orçamentos não têm dados de cliente associados!');
      
      // Listar orçamentos sem cliente
      const orphanBudgets = budgetsWithClients.filter(b => b.clients === null);
      console.log('\n📋 Orçamentos sem cliente:');
      orphanBudgets.forEach((b, i) => {
        console.log(`${i+1}. ID: ${b.id}, Client ID: ${b.client_id}, Valor: R$ ${b.total_amount}`);
      });
      
      // Verificar se os client_ids existem
      const missingClientIds = orphanBudgets.map(b => b.client_id);
      
      const { data: foundClients } = await supabase
        .from('clients')
        .select('id, name')
        .in('id', missingClientIds);
      
      console.log(`🔍 Encontrados ${foundClients?.length || 0} de ${missingClientIds.length} clientes referenciados`);
      
      if (foundClients && foundClients.length > 0) {
        console.log('\n📋 Clientes encontrados:');
        foundClients.forEach((c, i) => {
          console.log(`${i+1}. ID: ${c.id}, Nome: ${c.name}`);
        });
      }
    }
    
    // 4. Testar a consulta com filtros
    console.log('\n🔍 Testando consulta com filtros (como na tela do app)...');
    
    // Definir filtros semelhantes aos da tela
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30); // 30 dias atrás
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 30); // 30 dias à frente
    endDate.setHours(23, 59, 59, 999);
    
    // Consulta para contar total de registros
    let countQuery = supabase.from('budgets').select('id', { count: 'exact', head: true });
    
    // Consulta para buscar dados
    let dataQuery = supabase
      .from('budgets')
      .select('id, client_id, total_amount, status, payment_status, created_at, delivery_date, delivery_time, order_code, clients:client_id ( id, name, whatsapp )')
      .order('created_at', { ascending: false });

    // Aplicar filtro de data
    countQuery = countQuery
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString());
    dataQuery = dataQuery
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString());

    // Executar as consultas em paralelo
    const [{ count, error: countErr }, { data, error }] = await Promise.all([
      countQuery,
      dataQuery
    ]);
    
    if (countErr) {
      console.error('❌ Erro na consulta de contagem:', countErr.message);
      return;
    }
    
    if (error) {
      console.error('❌ Erro na consulta de dados:', error.message);
      return;
    }
    
    console.log(`✅ Consulta com filtros retornou ${data.length} de ${count} orçamentos.`);
    
    // 5. Mostrar alguns orçamentos de exemplo
    if (data && data.length > 0) {
      console.log('\n📝 Primeiros orçamentos encontrados:');
      data.slice(0, 3).forEach((budget, index) => {
        const clientName = budget.clients?.name || 'Cliente não encontrado';
        const orderCode = budget.order_code || `OC${budget.id.slice(0, 8)}`;
        const value = new Intl.NumberFormat('pt-BR', { 
          style: 'currency', 
          currency: 'BRL' 
        }).format(Number(budget.total_amount || 0));
        
        console.log(`${index + 1}. ${orderCode} - ${clientName} - ${value} - ${budget.status}`);
      });
    } else {
      console.log('⚠️ Nenhum orçamento encontrado com os filtros aplicados.');
    }
    
    console.log('\n🎯 Verificação concluída!');
    console.log('\n💡 Recomendações:');
    console.log('1. Verifique se os filtros de data na tela estão corretos');
    console.log('2. Verifique se há políticas RLS que possam estar bloqueando o acesso aos dados');
    console.log('3. Verifique se o usuário logado tem permissão para acessar os orçamentos');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  }
}

// Executar a verificação
fixBudgetSearch();