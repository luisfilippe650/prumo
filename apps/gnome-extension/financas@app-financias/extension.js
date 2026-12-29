// Indicador somente leitura: lê ~/.local/share/financas/painel.json, que o app Finanças gera.
// Não abre o banco de dados, não usa a rede e não altera nada.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {montarTextos} from './formato.js';

const SEGUNDOS_ENTRE_LEITURAS = 300;

const Indicador = GObject.registerClass(
class Indicador extends PanelMenu.Button {
    _init(arquivo) {
        super._init(0.0, 'Finanças');
        this._arquivo = arquivo;

        this._rotulo = new St.Label({text: 'Finanças', y_align: Clutter.ActorAlign.CENTER});
        this.add_child(this._rotulo);

        this._monitor = arquivo.monitor_file(Gio.FileMonitorFlags.WATCH_MOVES, null);
        this._monitorId = this._monitor.connect('changed', () => this._atualizar());
        this._relogioId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, SEGUNDOS_ENTRE_LEITURAS, () => {
            this._atualizar();
            return GLib.SOURCE_CONTINUE;
        });

        this._atualizar();
    }

    _lerPainel() {
        try {
            const [ok, bytes] = this._arquivo.load_contents(null);
            return ok ? JSON.parse(new TextDecoder().decode(bytes)) : null;
        } catch (_erro) {
            return null; // arquivo ainda não existe ou está ilegível
        }
    }

    _atualizar() {
        const textos = montarTextos(this._lerPainel());
        this.menu.removeAll();

        if (!textos) {
            this._rotulo.set_text('Finanças');
            this._rotulo.remove_style_class_name('financas-negativo');
            this.menu.addMenuItem(new PopupMenu.PopupMenuItem('Abra o app Finanças para gerar os dados.', {reactive: false}));
            return;
        }

        this._rotulo.set_text(textos.rotulo);
        if (textos.negativo)
            this._rotulo.add_style_class_name('financas-negativo');
        else
            this._rotulo.remove_style_class_name('financas-negativo');

        for (const linha of textos.linhas)
            this.menu.addMenuItem(new PopupMenu.PopupMenuItem(linha, {reactive: false}));

        if (textos.cartoes.length > 0) {
            this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem('Cartões'));
            for (const cartao of textos.cartoes)
                this.menu.addMenuItem(new PopupMenu.PopupMenuItem(cartao, {reactive: false}));
        }

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addMenuItem(new PopupMenu.PopupMenuItem(textos.rodape, {reactive: false}));

        const abrir = new PopupMenu.PopupMenuItem('Abrir Finanças');
        abrir.connect('activate', () => {
            try {
                GLib.spawn_command_line_async('financas');
            } catch (_erro) {
                Main.notify('Finanças', 'Não foi possível abrir o app.');
            }
        });
        this.menu.addMenuItem(abrir);
    }

    destroy() {
        if (this._relogioId) GLib.source_remove(this._relogioId);
        if (this._monitor) {
            this._monitor.disconnect(this._monitorId);
            this._monitor.cancel();
        }
        super.destroy();
    }
});

export default class FinancasExtension extends Extension {
    enable() {
        const caminho = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'share', 'financas', 'painel.json']);
        this._indicador = new Indicador(Gio.File.new_for_path(caminho));
        Main.panel.addToStatusArea(this.uuid, this._indicador);
    }

    disable() {
        this._indicador?.destroy();
        this._indicador = null;
    }
}
