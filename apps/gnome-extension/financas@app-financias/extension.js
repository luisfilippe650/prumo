// Indicador somente leitura: lê ~/.local/share/financas/painel.json (os dados) e painel-config.json
// (a aparência), que o app Prumo gera. Não abre o banco de dados, não usa a rede e não altera nada.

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
const LARGURA_DA_BARRA = 44;
const PERCENTUAL_DE_ALERTA = 90;

function lerJson(arquivo) {
    try {
        const [ok, bytes] = arquivo.load_contents(null);
        return ok ? JSON.parse(new TextDecoder().decode(bytes)) : null;
    } catch (_erro) {
        return null; // arquivo ainda não existe ou está ilegível
    }
}

const Indicador = GObject.registerClass(
class Indicador extends PanelMenu.Button {
    _init(pastaDaExtensao, arquivoDoPainel, arquivoDaConfiguracao) {
        super._init(0.0, 'Prumo');
        this._pasta = pastaDaExtensao;
        this._arquivoDoPainel = arquivoDoPainel;
        this._arquivoDaConfiguracao = arquivoDaConfiguracao;

        this._caixa = new St.BoxLayout({style_class: 'panel-status-menu-box prumo-caixa', y_align: Clutter.ActorAlign.CENTER});
        this._icone = new St.Icon({icon_size: 16, y_align: Clutter.ActorAlign.CENTER, style_class: 'prumo-icone'});
        this._rotulo = new St.Label({text: 'Prumo', y_align: Clutter.ActorAlign.CENTER});
        this._trilho = new St.Widget({style_class: 'prumo-trilho', width: LARGURA_DA_BARRA, height: 6, y_align: Clutter.ActorAlign.CENTER});
        this._preenchimento = new St.Widget({height: 6});
        this._trilho.add_child(this._preenchimento);
        this._caixa.add_child(this._icone);
        this._caixa.add_child(this._trilho);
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

    /** Mostra só o que o estilo escolhido pede: texto, logo, logo e texto, ou a barra de gasto. */
    _aplicarEstilo(configuracao, textos) {
        const {estilo, monocromatico} = configuracao;
        const comLogo = estilo === 'logo' || estilo === 'logo_e_texto';
        const comTexto = estilo === 'texto' || estilo === 'logo_e_texto' || estilo === 'barra';
        const comBarra = estilo === 'barra' && textos?.percentual !== null && textos?.percentual !== undefined;

        this._icone.visible = comLogo;
        if (comLogo) this._definirIcone(monocromatico);
        this._rotulo.visible = comTexto;
        this._trilho.visible = comBarra;

        if (comBarra) {
            const pct = Math.min(textos.percentual, 100);
            this._preenchimento.set_width(Math.round(LARGURA_DA_BARRA * pct / 100));
            this._preenchimento.style_class = monocromatico
                ? 'prumo-preenchimento'
                : textos.percentual >= PERCENTUAL_DE_ALERTA ? 'prumo-preenchimento-alerta' : 'prumo-preenchimento-cor';
        }
        const destacarNegativo = textos?.negativo && !monocromatico;
        if (destacarNegativo) this._rotulo.add_style_class_name('financas-negativo');
        else this._rotulo.remove_style_class_name('financas-negativo');
    }

    _atualizar() {
        const configuracao = lerConfiguracao(lerJson(this._arquivoDaConfiguracao));
        const textos = montarTextos(lerJson(this._arquivoDoPainel), configuracao);
        const menuT = textosDoMenu(configuracao.idioma);
        this.menu.removeAll();

        if (!textos) {
            this._rotulo.set_text('Prumo');
            this._aplicarEstilo({...configuracao, estilo: configuracao.estilo === 'logo' ? 'logo' : 'logo_e_texto'}, null);
            this.menu.addMenuItem(new PopupMenu.PopupMenuItem(menuT.semDados, {reactive: false}));
        } else {
            this._rotulo.set_text(textos.rotulo);
            this._aplicarEstilo(configuracao, textos);

            for (const linha of textos.linhas)
                this.menu.addMenuItem(new PopupMenu.PopupMenuItem(linha, {reactive: false}));

            if (textos.cartoes.length > 0) {
                this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(menuT.cartoes));
                for (const cartao of textos.cartoes)
                    this.menu.addMenuItem(new PopupMenu.PopupMenuItem(cartao, {reactive: false}));
            }

            this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
            this.menu.addMenuItem(new PopupMenu.PopupMenuItem(textos.rodape, {reactive: false}));
        }

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        if (configuracao.adicaoRapida)
            this.menu.addMenuItem(this._itemQueAbre(menuT.novoGasto, 'prumo --novo', menuT));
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
