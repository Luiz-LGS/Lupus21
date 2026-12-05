// Configuração do FontAwesome (React) para o Next.js.
// O CSS dos ícones é carregado aqui, em vez de ser injetado em tempo de execução,
// para os ícones não aparecerem gigantes antes da página terminar de carregar.
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";

config.autoAddCss = false;
