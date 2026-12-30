// Preferências no Gerenciador de Extensões. Gravam o mesmo painel-config.json que o app Prumo usa,
// então as duas telas ficam sempre iguais e a extensão reage na hora (ela observa o arquivo).

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {aplicarMudancas, CONFIGURACAO_PADRAO, lerConfiguracao, PREDEFINICOES, textosDasPreferencias} from './formato.js';

const PASTA = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'share', 'financas']);
const ARQUIVO = Gio.File.new_for_path(GLib.build_filenamev([PASTA, 'painel-config.json']));

function ler() {
    try {
        const [ok, bytes] = ARQUIVO.load_contents(null);
        return ok ? lerConfiguracao(JSON.parse(new TextDecoder().decode(bytes))) : CONFIGURACAO_PADRAO;
    } catch (_erro) {
        return CONFIGURACAO_PADRAO;
    }
}

/** Muda só o campo escolhido e troca o arquivo por inteiro (a extensão nunca lê um arquivo pela metade). */
function gravar(mudancas) {
    GLib.mkdir_with_parents(PASTA, 0o755);
    const nova = aplicarMudancas(ler(), mudancas);
    ARQUIVO.replace_contents(new TextEncoder().encode(JSON.stringify(nova, null, 2)), null, false,
        Gio.FileCreateFlags.REPLACE_DESTINATION, null);
    return nova;
}

function seletor(titulo, subtitulo, opcoes, atual, aoEscolher) {
    const linha = new Adw.ComboRow({title: titulo, subtitle: subtitulo});
    const modelo = new Gtk.StringList();
    opcoes.forEach(([, rotulo]) => modelo.append(rotulo));
    linha.set_model(modelo);
    linha.set_selected(Math.max(0, opcoes.findIndex(([valor]) => valor === atual)));
    linha.connect('notify::selected', () => aoEscolher(opcoes[linha.get_selected()][0]));
    return linha;
}

function interruptor(titulo, subtitulo, atual, aoMudar) {
    const linha = new Adw.SwitchRow({title: titulo, subtitle: subtitulo, active: atual});
    linha.connect('notify::active', () => aoMudar(linha.get_active()));
    return linha;
}

export default class PrumoPreferences extends ExtensionPreferences {
    fillPreferencesWindow(janela) {
        janela.set_search_enabled(false);
        const montar = () => {
            if (this._pagina) janela.remove(this._pagina);
            this._pagina = this._montarPagina(ler(), montar);
            janela.add(this._pagina);
        };
        montar();
    }

    _montarPagina(configuracao, remontar) {
        const T = textosDasPreferencias(configuracao.idioma);
        const pagina = new Adw.PreferencesPage({title: T.pagina, icon_name: 'preferences-system-symbolic'});

        const prontos = new Adw.PreferencesGroup({title: T.prontos});
        pagina.add(prontos);
        for (const [id, titulo, subtitulo] of [['barra', T.prontoBarra, T.prontoBarraSub], ['valor', T.prontoValor, T.prontoValorSub]]) {
            const linha = new Adw.ActionRow({title: titulo, subtitle: subtitulo});
            const botao = new Gtk.Button({label: T.aplicar, valign: Gtk.Align.CENTER});
            botao.connect('clicked', () => {
                gravar(PREDEFINICOES[id]);
                remontar();
            });
            linha.add_suffix(botao);
            prontos.add(linha);
        }

        const painel = new Adw.PreferencesGroup({title: T.painel, description: T.painelDescricao});
        pagina.add(painel);
        painel.add(seletor(T.exibicao, T.exibicaoSub,
            [['texto', T.texto], ['barra', T.barra], ['ambos', T.ambos]], configuracao.exibicao,
            valor => gravar({exibicao: valor})));
        painel.add(seletor(T.valor, T.valorSub,
            [['sobra', T.sobra], ['acumulado', T.acumulado], ['faturas', T.faturas], ['gasto_do_salario', T.gasto_do_salario], ['livre_por_dia', T.livre_por_dia]],
            configuracao.valor, valor => gravar({valor})));
        painel.add(seletor(T.percentual, T.percentualSub,
            [['gasto', T.gasto], ['restante', T.restante]], configuracao.percentual,
            valor => gravar({percentual: valor})));
        painel.add(interruptor(T.mostrarIcone, T.mostrarIconeSub, configuracao.mostrarIcone, v => gravar({mostrarIcone: v})));
        painel.add(interruptor(T.monocromatico, T.monocromaticoSub, configuracao.monocromatico, v => gravar({monocromatico: v})));

        painel.add(interruptor(T.corNoTexto, T.corNoTextoSub, configuracao.corNoTexto, v => gravar({corNoTexto: v})));

        const menu = new Adw.PreferencesGroup({title: T.menu});
        pagina.add(menu);
        menu.add(interruptor(T.adicaoRapida, T.adicaoRapidaSub, configuracao.adicaoRapida, v => gravar({adicaoRapida: v})));

        const geral = new Adw.PreferencesGroup({title: T.geral});
        pagina.add(geral);
        const idioma = seletor(T.idioma, T.idiomaSub, [['pt', 'Português'], ['en', 'English']], configuracao.idioma,
            valor => {
                if (valor === ler().idioma) return;
                gravar({idioma: valor});
                remontar();
            });
        geral.add(idioma);

        const sobre = new Adw.PreferencesGroup({title: T.sobre});
        pagina.add(sobre);
        const creditos = new Adw.ActionRow({title: T.creditos, subtitle: T.creditosSub});
        const link = new Gtk.LinkButton({uri: 'https://github.com/luisfilippe650/app_financias', label: 'GitHub', valign: Gtk.Align.CENTER});
        creditos.add_suffix(link);
        creditos.set_activatable_widget(link);
        sobre.add(creditos);

        return pagina;
    }
}
