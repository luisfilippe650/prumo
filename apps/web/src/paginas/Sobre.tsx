import logo from "../assets/prumo.svg";
import { Titulo } from "../componentes/basicos";
import { CREDITOS, SOBRE } from "../sobre";

function Link({ href, children }: { href: string; children: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export function Sobre() {
  return (
    <>
      <Titulo>Sobre</Titulo>
      <div className="sobre-marca">
        <img src={logo} alt="" width={96} height={96} />
        <div>
          <strong>{SOBRE.nome}</strong>
          <span>{SOBRE.lema}</span>
          <small>Versão {__VERSAO_DO_APP__}</small>
        </div>
      </div>

      <h2>Para que serve</h2>
      <p className="ajuda">
        O Prumo mostra quanto sobra em cada mês, quando cada parcela termina e quem ainda precisa te pagar.
        Tudo fica neste computador: não há conta, login nem envio de dados pela internet.
        O nome vem do fio de prumo, que aponta sempre para o chão: aqui, a direção certa para o seu dinheiro.
      </p>

      <h2>Seus dados</h2>
      <ul className="lista">
        <li><span>Banco de dados <small>~/.local/share/financas/financas.db</small></span></li>
        <li><span>Backups semanais <small>~/.local/share/financas/backups</small></span></li>
      </ul>

      <h2>Autor</h2>
      <ul className="lista">
        <li><span>{SOBRE.autor}</span></li>
        <li><span>GitHub <Link href={SOBRE.github}>github.com/luisfilippe650</Link></span></li>
        {SOBRE.linkedin && <li><span>LinkedIn <Link href={SOBRE.linkedin}>Perfil no LinkedIn</Link></span></li>}
        <li><span>Código-fonte <Link href={SOBRE.repositorio}>github.com/luisfilippe650/app_financias</Link></span></li>
      </ul>

      <h2>Créditos</h2>
      <p className="ajuda">Projeto de código aberto, licença {SOBRE.licenca}. Construído com o apoio do Claude Code, da Anthropic, e com estas peças:</p>
      <ul className="lista">
        {CREDITOS.map((c) => <li key={c.nome}><span>{c.nome} <small>{c.para}</small></span></li>)}
      </ul>
    </>
  );
}
