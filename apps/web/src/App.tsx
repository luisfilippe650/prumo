import { dataDeHoje } from "@financas/core";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api } from "./api/cliente";
import { CadastroRapido } from "./componentes/CadastroRapido";
import { Toast, type MensagemFlutuante } from "./componentes/Toast";
import { Claude } from "./paginas/Claude";
import { PrimeiraAbertura } from "./paginas/PrimeiraAbertura";
import { usarDados } from "./api/usar-dados";
import { Cadastros } from "./paginas/Cadastros";
import { Compras } from "./paginas/Compras";
import { Graficos } from "./paginas/Graficos";
import { Integracoes } from "./paginas/Integracoes";
import { Saude } from "./paginas/Saude";
import { Metas } from "./paginas/Metas";
import { Sobre } from "./paginas/Sobre";
import { PossoComprar } from "./paginas/PossoComprar";
import { Receber } from "./paginas/Receber";
import { Resumo } from "./paginas/Resumo";
import { t, usarIdioma } from "./i18n";

const mesAtual = dataDeHoje().slice(0, 7);

function Icone({ children }: { children: ReactNode }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const ABAS = [
  { id: "resumo", rotulo: "Resumo", icone: <Icone><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Icone>, pagina: () => <Resumo mesAtual={mesAtual} /> },
  { id: "compras", rotulo: "Compras", icone: <Icone><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10.5h18" /></Icone>, pagina: () => <Compras mesAtual={mesAtual} /> },
  { id: "posso", rotulo: "Posso comprar?", icone: <Icone><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" /><circle cx="12" cy="16.8" r="0.4" /></Icone>, pagina: () => <PossoComprar mesAtual={mesAtual} /> },
  { id: "receber", rotulo: "A receber", icone: <Icone><path d="M12 4v11" /><path d="m7.5 11 4.5 4.5 4.5-4.5" /><path d="M5 20h14" /></Icone>, pagina: () => <Receber mesAtual={mesAtual} /> },
  { id: "graficos", rotulo: "Gráficos", icone: <Icone><path d="M4 18 9 12l4 3 7-9" /></Icone>, pagina: () => <Graficos mesAtual={mesAtual} /> },
  { id: "saude", rotulo: "Saúde", icone: <Icone><path d="M3 12h4l2-5 4 10 2-5h6" /></Icone>, pagina: () => <Saude mesAtual={mesAtual} /> },
  { id: "metas", rotulo: "Metas", icone: <Icone><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="0.5" /></Icone>, pagina: () => <Metas mesAtual={mesAtual} /> },
  { id: "cadastros", rotulo: "Cadastros", icone: <Icone><path d="M5 7h14M5 12h14M5 17h14" /></Icone>, pagina: () => <Cadastros mesAtual={mesAtual} /> },
  { id: "claude", rotulo: "Claude", icone: <Icone><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></Icone>, pagina: () => <Claude /> },
  { id: "ubuntu", rotulo: "Ubuntu", icone: <Icone><rect x="4" y="5" width="16" height="11" rx="2" /><path d="M8 20h8M12 16v4" /></Icone>, pagina: () => <Integracoes /> },
  { id: "sobre", rotulo: "Sobre", icone: <Icone><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5" /><circle cx="12" cy="7.8" r="0.4" /></Icone>, pagina: () => <Sobre /> },
];

/** "#/posso" (atalho do painel do GNOME) abre direto a aba com esse id; qualquer outro endereço cai no Resumo. */
function abaDoEndereco(): string {
  return ABAS.find((a) => window.location.hash === `#/${a.id}`)?.id ?? ABAS[0].id;
}

function Aplicativo() {
  usarIdioma(); // redesenha tudo quando o idioma muda
  const [abaAtual, setAbaAtual] = useState(abaDoEndereco);
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [mensagem, setMensagem] = useState<MensagemFlutuante>();
  // Muda a cada alteração para a página aberta buscar os dados de novo.
  const [versaoDosDados, setVersaoDosDados] = useState(0);
  const aba = ABAS.find((a) => a.id === abaAtual) ?? ABAS[0];
  // O endereço acompanha a aba, para um atalho de fora ("prumo --posso-comprar") sempre mudar de fato o endereço.
  const irParaAba = (id: string) => {
    window.history.replaceState(null, "", `#/${id}`);
    setAbaAtual(id);
  };

  useEffect(() => {
    const aoMudarEndereco = () => setAbaAtual(abaDoEndereco());
    window.addEventListener("hashchange", aoMudarEndereco);
    return () => window.removeEventListener("hashchange", aoMudarEndereco);
  }, []);

  useEffect(() => {
    const aoApertarTecla = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "n") {
        evento.preventDefault();
        setCadastroAberto(true);
      }
    };
    window.addEventListener("keydown", aoApertarTecla);
    return () => window.removeEventListener("keydown", aoApertarTecla);
  }, []);

  // O atalho "Adicionar gasto" do painel do GNOME abre o app direto no cadastro rápido.
  useEffect(() => {
    const app = window.financasApp;
    if (!app) return;
    void app.cadastroPendente().then((pendente) => pendente && setCadastroAberto(true));
    return app.aoPedirNovoCadastro(() => setCadastroAberto(true));
  }, []);

  const fecharMensagem = useCallback(() => setMensagem(undefined), []);
  const atualizarPagina = () => setVersaoDosDados((v) => v + 1);

  function aoCadastrarCompra(compraId: number, descricao: string) {
    setCadastroAberto(false);
    atualizarPagina();
    void window.financasApp?.verificarAlertas();
    setMensagem({
      texto: t("“{descricao}” cadastrada", { descricao }),
      acao: {
        rotulo: t("Desfazer"),
        aoClicar: async () => {
          await api.removerCompra(compraId);
          atualizarPagina();
          setMensagem({ texto: t("Cadastro desfeito") });
        },
      },
    });
  }

  return (
    <div className="aplicativo">
      <nav className="menu">
        <button className="menu-novo" onClick={() => setCadastroAberto(true)}>
          {t("Novo")}
          <kbd>Ctrl N</kbd>
        </button>
        {ABAS.map((a) => (
          <button key={a.id} className={a.id === abaAtual ? "ativa" : undefined} onClick={() => irParaAba(a.id)}>
            {a.icone}
            {t(a.rotulo)}
          </button>
        ))}
      </nav>
      <main className="conteudo" key={`${aba.id}-${versaoDosDados}`}>{aba.pagina()}</main>
      {cadastroAberto && <CadastroRapido mesAtual={mesAtual} aoFechar={() => setCadastroAberto(false)} aoSalvar={aoCadastrarCompra} />}
      {mensagem && <Toast mensagem={mensagem} aoFechar={fecharMensagem} />}
    </div>
  );
}

/** A janela pequena do "Adicionar gasto" (prumo --novo-rapido): só o formulário, e a janela fecha ao salvar ou cancelar. */
const ENDERECO_DA_JANELINHA = "#/novo";

function JanelaDoCadastroRapido() {
  usarIdioma();
  useEffect(() => document.documentElement.classList.add("janelinha"), []);
  const fechar = () => window.close();
  const aoSalvar = () => {
    void window.financasApp?.verificarAlertas();
    fechar();
  };
  return <CadastroRapido mesAtual={mesAtual} aoFechar={fechar} aoSalvar={aoSalvar} />;
}

/** Na primeira abertura (sem saldo inicial) mostra as boas-vindas; depois, o app. */
export function App() {
  usarIdioma();
  if (window.location.hash === ENDERECO_DA_JANELINHA) return <JanelaDoCadastroRapido />;
  const { dados: saldo, carregando, erro, recarregar } = usarDados(() => api.obterSaldoInicial());
  if (carregando) return null;
  if (erro) return <p className="vazio" style={{ padding: 40 }}>{erro}</p>;
  if (saldo === null) return <PrimeiraAbertura mesAtual={mesAtual} aoConcluir={() => void recarregar()} />;
  return <Aplicativo />;
}
