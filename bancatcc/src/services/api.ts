const BASE_URL = 'http://localhost:3001';

export const MSG_ERRO_API =
  'Erro ao conectar na API. Confere se o json-server está rodando (npm run api).';

async function tentarFetch(url: string, options: RequestInit): Promise<Response> {
  let ultimoErro: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      return await fetch(url, options);
    } catch (err) {
      ultimoErro = err;
      if (i < 2) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }
  throw ultimoErro;
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const resp = await tentarFetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!resp.ok) {
    throw new Error(`Erro ${resp.status} em ${path}`);
  }

  const texto = await resp.text();
  if (!texto) return undefined as T;
  return JSON.parse(texto) as T;
}

export function criarCrudService<T, N>(colecao: string) {
  return {
    listar: () => request<T[]>(`/${colecao}`),
    buscarPorId: (id: number) => request<T>(`/${colecao}/${id}`),
    criar: (dados: N) => request<T>(`/${colecao}`, { method: 'POST', body: JSON.stringify(dados) }),
    atualizar: (id: number, dados: Partial<T>) =>
      request<T>(`/${colecao}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
    excluir: (id: number) => request<void>(`/${colecao}/${id}`, { method: 'DELETE' }),
  };
}
