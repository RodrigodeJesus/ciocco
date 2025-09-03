/**
 * Script para testar a listagem de orçamentos e verificar conectividade
 */

const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase (mesmo do config/supabase.ts)
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testBudgetsList() {
  console.log('🔗 Testando conectividade com Supabase...');
  
  try {
    // 1. Verificar conectividade básica
    const { data: healthCheck, error: healthError } = await supabase
      .from('budgets')
      .select('id')
      .limit(1);
      
    if (healthError) {
      console.error('❌ Erro de conectividade:', healthError.message);
      return;
    }
    
    console.log('✅ Conectividade OK');
    
    // 2. Contar total de orçamentos
    const { count: totalBudgets, error: countError } = await supabase
      .from('budgets')
      .select('id', { count: 'exact', head: true });
      
    if (countError) {
      console.error('❌ Erro ao contar orçamentos:', countError.message);
      return;
    }
    
    console.log(`📊 Total de orçamentos no banco: ${totalBudgets}`);
    
    // 3. Buscar alguns orçamentos com dados de clientes
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select(`
        id,
        client_id,
        total_amount,
        status,
        payment_status,
        created_at,
        delivery_date,
        delivery_time,
        order_code,
        clients:client_id (
          id,
          name,
          whatsapp
        )
      `)
      .order('created_at', { ascending: false })
      .limit(5);
      
    if (budgetsError) {
      console.error('❌ Erro ao buscar orçamentos:', budgetsError.message);
      return;
    }
    
    console.log('\n📋 Últimos 5 orçamentos:');
    budgets.forEach((budget, index) => {
      const os = budget.order_code || `OC${budget.id.slice(0, 8)}`;
      const clientName = budget.clients?.name || 'Cliente não encontrado';
      const value = new Intl.NumberFormat('pt-BR', { 
        style: 'currency', 
        currency: 'BRL' 
      }).format(Number(budget.total_amount || 0));
      
      console.log(`${index + 1}. ${os} - ${clientName} - ${value} - ${budget.status}`);
    });
    
    // 4. Verificar estrutura de dados dos clientes
    const { count: totalClients, error: clientsCountError } = await supabase
      .from('clients')
      .select('id', { count: 'exact', head: true });
      
    if (!clientsCountError) {
      console.log(`\n👥 Total de clientes no banco: ${totalClients}`);
    }
    
    // 5. Verificar produtos
    const { count: totalProducts, error: productsCountError } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('active', true);
      
    if (!productsCountError) {
      console.log(`📦 Total de produtos ativos: ${totalProducts}`);
    }
    
    console.log('\n🎉 Teste concluído com sucesso!');
    console.log('\n💡 Dica: Se não há orçamentos no banco, você pode criar alguns através do app.');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  }
}

// Executar o teste
testBudgetsList();