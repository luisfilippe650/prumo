// Indicador somente leitura: lê ~/.local/share/financas/painel.json (os dados) e painel-config.json
// (a aparência), que o app Prumo e as preferências da extensão gravam. Não abre o banco, não usa a rede.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {lerConfiguracao, montarTextos, textosDoMenu} from './formato.js';

const SEGUNDOS_ENTRE_LEITURAS = 300;
const LARGURA_DA_BARRA_NO_PAINEL = 64;
const LARGURA_DA_BARRA_NO_MENU = 240;

function lerJson(arquivo) {
    try {
        const [ok, bytes] = arquivo.load_contents(null);
        return ok ? JSON.parse(new TextDecoder().decode(bytes)) : null;
    } catch (_erro) {
        return null; // arquivo ainda não existe ou está ilegível
    }
}

/** Barra de progresso: um trilho com um preenchimento por cima. */
function criarBarra(largura, altura) {
    const trilho = new St.Widget({style_class: 'prumo-trilho', width: largura, height: altura, y_align: Clutter.ActorAlign.CENTER});
    const preenchimento = new St.Widget({height: altura});
    trilho.add_child(preenchimento);
    return {trilho, preenchimento};
}

function preencher(barra, largura, percentual, nivel, monocromatico) {
    const pct = Math.min(100, Math.max(0, percentual));
    barra.preenchimento.set_width(Math.round(largura * pct / 100));
    barra.preenchimento.style_class = monocromatico ? 'prumo-nivel-mono' : `prumo-nivel-${nivel ?? 'baixo'}`;
}

const Indicador = GObject.registerClass(
class Indicador extends PanelMenu.Button {
    _init(pastaDaExtensao, arquivoDoPainel, arquivoDaConfiguracao) {
        super._init(0.0, 'Prumo');
        this._pasta = pastaDaExtensao;
        this._arquivoDoPainel = arquivoDoPainel;
        this._arquivoDaConfiguracao = arquivoDaConfiguracao;

        this._caixa = new St.BoxLayout({style_class: 'panel-status-menu-box prumo-caixa', y_align: Clutter.ActorAlign.CENTER});
        this._icone = new St.Icon({icon_size: 16, y_align: Clutter.ActorAlign.CENTER});
        this._rotulo = new St.Label({text: 'Prumo', y_align: Clutter.ActorAlign.CENTER});
        this._barra = criarBarra(LARGURA_DA_BARRA_NO_PAINEL, 6);
        this._caixa.add_child(this._icone);
        this._caixa.add_child(this._barra.trilho);
        this._caixa.add_child(this._rotulo);
        this.add_child(this._caixa);

        this._monitores = [arquivoDoPainel, arquivoDaConfiguracao].map(arquivo => {
            const monitor = arquivo.monitor_file(Gio.FileMonitorFlags.WATCH_MOVES, null);
            const id = monitor.connect('changed', () => this._atualizar());
            return {monitor, id};
        });
        this._relogioId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, SEGUNDOS_ENTRE_LEITURAS, () => {
            this._atualizar();
            return GLib.SOURCE_CONTINUE;
        });

        this._atualizar();
    }

    _definirIcone(monocromatico) {
        const nome = monocromatico ? 'prumo-symbolic.svg' : 'prumo.svg';
        this._icone.set_gicon(Gio.icon_new_for_string(GLib.build_filenamev([this._pasta, 'icones', nome])));
    }

    /** O painel mostra o logo, o texto e a barra conforme a configuração. */
    _aplicarNoPainel(configuracao, textos) {
        const {exibicao, mostrarIcone, monocromatico} = configuracao;
        const comBarra = exibicao !== 'texto' && textos?.renda;
        // Sem a barra (ou sem renda para calculá-la), o texto continua aparecendo para o painel nunca ficar vazio.
        const comTexto = exibicao !== 'barra' || !comBarra;
        const comLogo = mostrarIcone || (!comTexto && !comBarra);

        this._icone.visible = comLogo;
        if (comLogo) this._definirIcone(monocromatico);
        this._rotulo.visible = comTexto;
        this._barra.trilho.visible = !!comBarra;
        if (comBarra) preencher(this._barra, LARGURA_DA_BARRA_NO_PAINEL, textos.renda.percentual, textos.renda.nivel, monocromatico);

        for (const nivel of ['baixo', 'medio', 'alto', 'critico']) this._rotulo.remove_style_class_name(`prumo-texto-${nivel}`);
        if (textos?.corDoTexto && !monocromatico) this._rotulo.add_style_class_name(`prumo-texto-${textos.corDoTexto}`);

        if (textos?.negativo && !monocromatico) this._rotulo.add_style_class_name('prumo-negativo');
        else this._rotulo.remove_style_class_name('prumo-negativo');
    }

    /** Linha do menu com título, valor, barra e legenda. */
    _blocoComBarra({titulo, texto, percentual, nivel, legenda}, monocromatico) {
        const item = new PopupMenu.PopupBaseMenuItem({reactive: false, can_focus: false});
        const coluna = new St.BoxLayout({vertical: true, x_expand: true, style_class: 'prumo-bloco'});
        const cabecalho = new St.BoxLayout({x_expand: true});
        cabecalho.add_child(new St.Label({text: titulo, x_expand: true, style_class: 'prumo-titulo'}));
        cabecalho.add_child(new St.Label({text: texto, style_class: 'prumo-valor'}));
        coluna.add_child(cabecalho);
        if (percentual !== null) {
            const barra = criarBarra(LARGURA_DA_BARRA_NO_MENU, 8);
            preencher(barra, LARGURA_DA_BARRA_NO_MENU, percentual, nivel ?? 'baixo', monocromatico);
            coluna.add_child(barra.trilho);
        }
        coluna.add_child(new St.Label({text: legenda, style_class: 'prumo-legenda'}));
        item.add_child(coluna);
        return item;
    }

    _atualizar() {
        const configuracao = lerConfiguracao(lerJson(this._arquivoDaConfiguracao));
        const textos = montarTextos(lerJson(this._arquivoDoPainel), configuracao);
        const menuT = textosDoMenu(configuracao.idioma);
        this.menu.removeAll();

        if (!textos) {
            this._rotulo.set_text('Prumo');
            this._aplicarNoPainel({...configuracao, exibicao: 'texto', mostrarIcone: true}, null);
            this.menu.addMenuItem(new PopupMenu.PopupMenuItem(menuT.semDados, {reactive: false}));
        } else {
            this._rotulo.set_text(textos.rotulo);
            this._aplicarNoPainel(configuracao, textos);

            for (const linha of textos.linhas)
                this.menu.addMenuItem(new PopupMenu.PopupMenuItem(linha, {reactive: false}));

            this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
            this.menu.addMenuItem(textos.renda
                ? this._blocoComBarra(textos.renda, configuracao.monocromatico)
                : new PopupMenu.PopupMenuItem(menuT.semRenda, {reactive: false}));

            if (textos.orcamento) this.menu.addMenuItem(this._blocoComBarra(textos.orcamento, configuracao.monocromatico));

            if (textos.vencimentos.length > 0) {
                this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(menuT.vencimentos));
                for (const vencimento of textos.vencimentos)
                    this.menu.addMenuItem(new PopupMenu.PopupMenuItem(vencimento, {reactive: false}));
            }

            if (textos.cartoes.length > 0) {
                this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(menuT.cartoes));
                for (const cartao of textos.cartoes)
                    this.menu.addMenuItem(this._blocoComBarra({...cartao, nivel: 'baixo'}, configuracao.monocromatico));
            }

            this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
            this.menu.addMenuItem(new PopupMenu.PopupMenuItem(textos.rodape, {reactive: false}));
        }

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        if (configuracao.adicaoRapida)
            this.menu.addMenuItem(this._itemQueAbre(menuT.novoGasto, 'prumo --novo-rapido', menuT));
        this.menu.addMenuItem(this._itemQueAbre(menuT.possoComprar, 'prumo --posso-comprar', menuT));
        this.menu.addMenuItem(this._itemQueAbre(menuT.abrir, 'prumo', menuT));
    }

    _itemQueAbre(titulo, comando, menuT) {
        const item = new PopupMenu.PopupMenuItem(titulo);
        item.connect('activate', () => {
            try {
                GLib.spawn_command_line_async(comando);
            } catch (_erro) {
                Main.notify('Prumo', menuT.erroAoAbrir);
            }
        });
        return item;
    }

    destroy() {
        if (this._relogioId) GLib.source_remove(this._relogioId);
        for (const {monitor, id} of this._monitores ?? []) {
            monitor.disconnect(id);
            monitor.cancel();
        }
        super.destroy();
    }
});

export default class FinancasExtension extends Extension {
    enable() {
        const pasta = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'share', 'financas']);
        this._indicador = new Indicador(
            this.path,
            Gio.File.new_for_path(GLib.build_filenamev([pasta, 'painel.json'])),
            Gio.File.new_for_path(GLib.build_filenamev([pasta, 'painel-config.json'])),
        );
        Main.panel.addToStatusArea(this.uuid, this._indicador);
    }

    disable() {
        this._indicador?.destroy();
        this._indicador = null;
    }
}
