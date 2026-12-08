// Frame-buster (compensação anti-framing — baseline A7/A39, THREAT-MODEL §1).
//
// O GitHub Pages não permite header HTTP, e `frame-ancestors` só vale por
// header (por `<meta>` o navegador ignora a diretiva e ainda avisa no
// console — foi a mensagem informativa que originou o A39). Sem header, a
// proteção contra framing é este frame-buster: se a página estiver dentro
// de um iframe, ela sai dele e assume o topo. A comparação e a escrita de
// `location` são seguras cross-origin; o try/catch mantém o console
// silencioso caso o iframe esteja sandboxed sem allow-top-navigation
// (a escrita lançaria SecurityError sem ele). Não é <script> inline no
// index.html: a CSP meta tem `script-src 'self'` e o inline seria
// bloqueado (e geraria erro no console).
try {
  const topo = window.top;
  if (topo !== null && topo !== window.self) {
    topo.location.href = window.self.location.href;
  }
} catch {
  // Sem acesso ao topo (iframe sandboxed): nada a fazer. O conteúdo
  // continua visível, mas a página não tem login nem ação que mude
  // estado — o pior caso é exibição embutida sem dado a roubar.
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Elemento #root não encontrado — o HTML não carregou.');
}
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
