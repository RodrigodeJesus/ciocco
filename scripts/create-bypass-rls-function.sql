-- Função para inserir orçamentos ignorando as políticas RLS
CREATE OR REPLACE FUNCTION insert_budget_bypass_rls(
  p_client_id UUID,
  p_total_amount NUMERIC,
  p_status TEXT,
  p_payment_status TEXT,
  p_delivery_date TEXT,
  p_delivery_time TEXT,
  p_order_code TEXT,
  p_notes TEXT,
  p_created_at TIMESTAMPTZ
) RETURNS UUID AS $$
DECLARE
  v_budget_id UUID;
BEGIN
  -- Inserir o orçamento com SECURITY DEFINER para ignorar RLS
  INSERT INTO budgets (
    client_id,
    total_amount,
    status,
    payment_status,
    delivery_date,
    delivery_time,
    order_code,
    notes,
    created_at
  ) VALUES (
    p_client_id,
    p_total_amount,
    p_status,
    p_payment_status,
    p_delivery_date,
    p_delivery_time,
    p_order_code,
    p_notes,
    p_created_at
  ) RETURNING id INTO v_budget_id;
  
  RETURN v_budget_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comentário para explicar a função
COMMENT ON FUNCTION insert_budget_bypass_rls IS 'Função para inserir orçamentos ignorando as políticas RLS. Deve ser usada apenas para testes.';