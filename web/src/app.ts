import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Row { id: string; status: string; prazo: string; atrasado: boolean }

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: `
    <h1>Triagem de ordens (dados fictícios)</h1>
    <input type="password" placeholder="Token do operador ou aprovador" [(ngModel)]="token" />
    <button (click)="load()">Atualizar</button>
    <textarea rows="3" [(ngModel)]="texto" aria-label="Texto da ordem"></textarea>
    <button (click)="register()">Registrar</button>
    <p class="err">{{ error() }}</p>
    <table>
      <tr><th>Caso</th><th>Status</th><th>Prazo</th><th>Ações</th></tr>
      @for (c of cases(); track c.id) {
        <tr>
          <td>{{ c.id.slice(0, 8) }}</td><td>{{ c.status }}</td><td>{{ c.prazo }}{{ c.atrasado ? ' (atrasado)' : '' }}</td>
          <td>
            @if (c.status === 'pendente') {
              <button (click)="act(c.id, 'aprovar')">Aprovar</button>
              <button (click)="act(c.id, 'rejeitar')">Rejeitar</button>
            }
            @if (c.status === 'aprovado') { <button (click)="act(c.id, 'exportar')">Exportar</button> }
          </td>
        </tr>
      } @empty { <tr><td colspan="4">Nenhum caso</td></tr> }
    </table>
    <pre>{{ csv() }}</pre>
  `,
})
export class App {
  token = '';
  texto = 'Processo 0000001-00.2030.8.19.0001, CPF 123.456.789-09, de 01/01/2030 a 30/06/2030.';
  cases = signal<Row[]>([]);
  error = signal('');
  csv = signal('');

  private async call(path: string, method = 'GET', body?: object) {
    this.error.set('');
    const res = await fetch('/api/casos' + path, { method, headers: { authorization: `Bearer ${this.token}` }, body: body && JSON.stringify(body) });
    if (!res.ok) { this.error.set((await res.json().catch(() => ({}))).error ?? 'falha'); return null; }
    return res;
  }

  async load() { const res = await this.call(''); if (res) this.cases.set(await res.json()); }
  async register() { if (await this.call('', 'POST', { texto: this.texto })) await this.load(); }
  async act(id: string, action: string) {
    const res = await this.call(`/${id}/${action}`, 'POST');
    if (!res) return;
    if (action === 'exportar') this.csv.set(await res.text());
    await this.load();
  }
}
