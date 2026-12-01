function pad(n: number) {
  return n < 10 ? '0' + n : String(n);
}

export function agoraLocal(): string {
  const agora = new Date();
  const data = `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`;
  const hora = `${pad(agora.getHours())}:${pad(agora.getMinutes())}:${pad(agora.getSeconds())}`;
  return `${data}T${hora}`;
}

export function formatarData(iso?: string): string {
  if (!iso) return '-';
  const partes = iso.slice(0, 10).split('-');
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function formatarDataHora(iso?: string): string {
  if (!iso) return '-';
  return `${formatarData(iso)} ${iso.slice(11, 16)}`;
}

export function horaFim(iso: string, duracaoMinutos: number): string {
  const dt = new Date(new Date(iso).getTime() + duracaoMinutos * 60000);
  return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return mb.toFixed(1).replace('.', ',') + ' MB';
}

export function formatarNota(nota?: number): string {
  if (nota === undefined) return '-';
  return nota.toFixed(1).replace('.', ',');
}

export function paraInputDataHora(iso: string) {
  return iso.slice(0, 16);
}

export function deInputDataHora(valor: string) {
  if (valor.length === 16) return valor + ':00';
  return valor;
}
