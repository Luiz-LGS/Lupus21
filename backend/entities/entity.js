// [AULA] Classe base de todas as entidades (igual ao entities/entity.js do professor).
// [CORRIGIDO] O toJSON antigo copiava tambem "constructor" e "toJSON" (funcoes) para o JSON.
// Agora so copiamos getters, e valores que sao funcao sao ignorados.
export default class Entity{

    constructor(){

    }

    toJSON(){

        let props = Object.getOwnPropertyNames(Object.getPrototypeOf(this));

        let json = {};

        for(let prop of props){
            if(prop === "constructor" || prop === "toJSON") continue;
            let valor = this[prop];
            if(typeof valor === "function") continue;
            json[prop] = valor;
        }

        return json;
    }

}
