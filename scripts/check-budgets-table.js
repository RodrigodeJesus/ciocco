/**
 * Script para verificar a estrutura da tabela de orçamentos
 */

const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase
const supabaseUrl = 'https://wvpjlcnrffhsikhwvtfr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2cGpsY25yZmZoc2lraHd2dGZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5NDg4MzUsImV4cCI6MjA3MDUyNDgzNX0.LDL0iGWAvmL3jKG6pYwcIyGKBNoQfEaRQ9vQLnvI-xw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkBudgetsTable() {
  console.log('🔍 Verificando tabela de orçamentos...');
  
  try {
    // 1. Verificar se a tabela budgets existe
    const { data: tables, error: tablesError } = await supabase
      .from('pg_tables')
      .select('tablename')
      .eq('schemaname', 'public');
    
    if (tablesError) {
      console.error('❌ Erro ao listar tabelas:', tablesError.message);
      // Tentar uma abordagem alternativa
      console.log('Tentando abordagem alternativa...');
    } else {
      console.log('📊 Tabelas encontradas:');
      tables.forEach(t => console.log(`- ${t.tablename}`));
      
      const hasBudgetsTable = tables.some(t => t.tablename === 'budgets');
      if (!hasBudgetsTable) {
        console.log('⚠️ Tabela de orçamentos não encontrada!');
      }
    }
    
    // 2. Verificar se há dados na tabela budgets
    console.log('\n🔍 Verificando dados na tabela budgets...');
    
    const { count, error: countError } = await supabase
      .from('budgets')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('❌ Erro ao contar orçamentos:', countError.message);
    } else {
      console.log(`✅ Total de orçamentos: ${count}`);
    }
    
    // 3. Verificar políticas RLS na tabela budgets
    console.log('\n🔒 Verificando políticas de segurança...');
    console.log('Nota: Não é possível verificar políticas RLS diretamente via API.');
    console.log('Recomendação: Verifique as políticas no painel do Supabase.');
    
    // 4. Verificar se há usuários cadastrados
    console.log('\n👤 Verificando usuários cadastrados...');
    
    // Não podemos listar usuários diretamente, mas podemos tentar uma consulta indireta
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('email, role, approved')
      .limit(5);
    
    if (usersError) {
      console.error('❌ Erro ao buscar usuários:', usersError.message);
    } else if (users && users.length > 0) {
      console.log(`✅ Encontrados ${users.length} usuários:`);
      users.forEach(u => {
        console.log(`- ${u.email} (${u.role}) - ${u.approved ? 'Aprovado' : 'Pendente'}`);
      });
    } else {
      console.log('⚠️ Nenhum usuário encontrado ou acesso negado.');
    }
    
    // 5. Verificar se há clientes cadastrados
    console.log('\n👥 Verificando clientes cadastrados...');
    
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('id, name, whatsapp')
      .limit(5);
    
    if (clientsError) {
      console.error('❌ Erro ao buscar clientes:', clientsError.message);
    } else if (clients && clients.length > 0) {
      console.log(`✅ Encontrados ${clients.length} clientes:`);
      clients.forEach(c => {
        console.log(`- ${c.name} (${c.whatsapp || 'Sem telefone'})`);
      });
    } else {
      console.log('⚠️ Nenhum cliente encontrado ou acesso negado.');
    }
    
    console.log('\n🎯 Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
  }
}

// Executar a verificação
checkBudgetsTable();