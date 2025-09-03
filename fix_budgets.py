# Script para corrigir o erro de sintaxe no arquivo budgets/index.tsx

def fix_file():
    file_path = 'app/(tabs)/budgets/index.tsx'
    
    try:
        # Ler o conteúdo do arquivo
        with open(file_path, 'r', encoding='utf-8') as file:
            content = file.read()
        
        # Verificar se há uma exportação duplicada
        if 'export default BudgetsScreen;' in content and 'export default function BudgetsScreen()' in content:
            # Remover a exportação duplicada
            content = content.replace('export default BudgetsScreen;', '')
        
        # Dividir o conteúdo em linhas para análise
        lines = content.splitlines()
        
        # Verificar o balanceamento de chaves
        open_braces = 0
        close_braces = 0
        for line in lines:
            open_braces += line.count('{')
            close_braces += line.count('}')
        
        # Se houver um desbalanceamento, tentar corrigir
        if open_braces > close_braces:
            # Faltam chaves de fechamento
            missing_braces = open_braces - close_braces
            # Adicionar chaves de fechamento no final do arquivo
            for _ in range(missing_braces):
                lines.append('}')
            print(f'Adicionadas {missing_braces} chaves de fechamento')
        elif close_braces > open_braces:
            # Há chaves de fechamento extras
            excess_braces = close_braces - open_braces
            # Remover chaves de fechamento extras do final do arquivo
            brace_count = 0
            for i in range(len(lines) - 1, -1, -1):
                if '}' in lines[i]:
                    # Contar e remover chaves de fechamento extras
                    for j in range(len(lines[i]) - 1, -1, -1):
                        if lines[i][j] == '}' and brace_count < excess_braces:
                            lines[i] = lines[i][:j] + lines[i][j+1:]
                            brace_count += 1
                    # Se a linha ficou vazia, removê-la
                    if not lines[i].strip():
                        lines.pop(i)
                if brace_count >= excess_braces:
                    break
            print(f'Removidas {brace_count} chaves de fechamento extras')
        
        # Verificar se a última linha não termina com ponto e vírgula ou chave
        if lines and not (lines[-1].strip().endswith(';') or lines[-1].strip().endswith('}')):
            # Adicionar ponto e vírgula se necessário
            lines[-1] = lines[-1].rstrip() + ';'
        
        # Remover linhas vazias no final
        while lines and not lines[-1].strip():
            lines.pop()
        
        # Escrever o conteúdo modificado de volta para o arquivo
        with open(file_path, 'w', encoding='utf-8') as file:
            file.write('\n'.join(lines))
        
        print(f'Arquivo {file_path} corrigido com sucesso!')
        return True
    
    except Exception as e:
        print(f'Erro ao corrigir o arquivo: {e}')
        return False

if __name__ == '__main__':
    fix_file()