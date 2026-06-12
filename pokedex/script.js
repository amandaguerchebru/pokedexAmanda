// URL base da PokéAPI para buscar dados dos pokémons
const apiBase = 'https://pokeapi.co/api/v2';

// Referências aos elementos HTML que vamos atualizar dinamicamente
const pokemonGallery = document.getElementById('pokemonGallery');
const pokemonCount = document.getElementById('pokemonCount');
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const detailName = document.getElementById('detailName');
const detailId = document.querySelector('.detail-id');
const detailTypes = document.getElementById('detailTypes');
const detailClassification = document.getElementById('detailClassification');
const detailHeight = document.getElementById('detailHeight');
const detailWeight = document.getElementById('detailWeight');
const detailExp = document.getElementById('detailExp');
const detailAbilities = document.getElementById('detailAbilities');
const detailDescription = document.getElementById('detailDescription');
const detailImagePlaceholder = document.querySelector('.detail-image-placeholder');
const detailPanel = document.querySelector('.detail-panel');
const evolutionChainContainer = document.getElementById('evolutionChain');

// Mapa de cores por tipo para pintar o painel de detalhes
const typeColors = {
    normal: '#A8A77A',
    fire: '#F08030',
    water: '#6890F0',
    electric: '#F8D030',
    grass: '#78C850',
    ice: '#98D8D8',
    fighting: '#C03028',
    poison: '#A040A0',
    ground: '#E0C068',
    flying: '#A890F0',
    psychic: '#F85888',
    bug: '#A8B820',
    rock: '#B8A038',
    ghost: '#705898',
    dragon: '#7038F8',
    dark: '#705848',
    steel: '#B8B8D0',
    fairy: '#EE99AC'
};

// ===== TRADUÇÃO DE TIPOS =====
// Este objeto mapeia os nomes em inglês dos tipos de Pokémon para português
// É usado para melhorar a experiência do usuário mostrando o texto na sua língua
const tiposEmPortugues = {
    normal: 'Normal',
    fire: 'Fogo',
    water: 'Água',
    electric: 'Elétrico',
    grass: 'Grama',
    ice: 'Gelo',
    fighting: 'Lutador',
    poison: 'Venenoso',
    ground: 'Terra',
    flying: 'Voador',
    psychic: 'Psíquico',
    bug: 'Inseto',
    rock: 'Rocha',
    ghost: 'Fantasma',
    dragon: 'Dragão',
    dark: 'Sombrio',
    steel: 'Aço',
    fairy: 'Fada'
};

// ===== TRADUÇÃO DE HABILIDADES =====
// Este objeto mapeia as habilidades mais comuns do inglês para português
// Habilidades são efeitos especiais que o Pokémon pode ter em combate
const habilidadesEmPortugues = {
    'static': 'Eletrostática',
    'lightning-rod': 'Ponta de Raio',
    'compound-eyes': 'Olhos de Inseto',
    'simple': 'Simplório',
    'water-absorb': 'Absorve Água',
    'hydration': 'Hidratação',
    'regrowth': 'Recuperação',
    'natural-cure': 'Cura Natural',
    'blaze': 'Lava Ardente',
    'flash-fire': 'Contra-fogo',
    'overgrow': 'Mata-Brava',
    'chlorophyll': 'Fotossíntese',
    'torrent': 'Torrente',
    'rain-dish': 'Prato da Chuva',
    'keen-eye': 'Olhar Atento',
    'tangled-feet': 'Pés Presos',
    'inner-focus': 'Foco Interior',
    'big-pecks': 'Bico Afiado',
    'keen-eye': 'Olhar Atento',
    'wonder-skin': 'Pele Milagrosa',
    'immunity': 'Imunidade',
    'insomnia': 'Insônia',
    'magic-bounce': 'Rebote Mágico',
    'pressure': 'Pressão',
    'serene-grace': 'Serenata',
    'static': 'Eletrostática',
    'synchronize': 'Sincronismo',
    'trace': 'Decalque',
    'volt-absorb': 'Absorve Eletricidade'
};

// ===== FUNÇÃO DE TRADUÇÃO GENÉRICA =====
/**
 * Traduz um termo (tipo ou habilidade) do inglês para português
 * @param {string} termo - O termo em inglês vindo da API (ex: "fire", "water", "static")
 * @param {string} tipo - O tipo de tradução desejada: 'tipo' ou 'habilidade'
 * @returns {string} - O termo traduzido em português, ou o termo original se não encontrar
 * 
 * Exemplo de uso:
 *   traduzir('fire', 'tipo')      // retorna 'Fogo'
 *   traduzir('static', 'habilidade') // retorna 'Eletrostática'
 *   traduzir('unknown-term', 'tipo') // retorna 'unknown-term' (não encontrado)
 */
function traduzir(termo, tipo) {
    // Remove espaços em branco no início e fim, e converte para minúsculas
    const termoNormalizado = termo.trim().toLowerCase();
    
    // Escolhe qual dicionário usar baseado no tipo de tradução
    let dicionario;
    if (tipo === 'tipo') {
        dicionario = tiposEmPortugues;
    } else if (tipo === 'habilidade') {
        dicionario = habilidadesEmPortugues;
    } else {
        console.warn(`Tipo de tradução inválido: ${tipo}`);
        return termo;
    }
    
    // Retorna a tradução se existir, caso contrário retorna o termo original
    return dicionario[termoNormalizado] || termo;
}

// Variáveis de estado para guardar todos os pokémons e o card ativo
let allPokemon = [];
let activeCard = null;

// 1) Busca a lista dos primeiros 151 pokémons da API
async function fetchPokemonList(limit = 151) {
    const response = await fetch(`${apiBase}/pokemon?limit=${limit}`);
    const data = await response.json();
    return data.results;
}

// 2) Busca os dados completos de um pokémon usando a URL retornada pela API
async function fetchPokemonDetails(url) {
    const response = await fetch(url);
    return response.json();
}

// Busca os dados completos de um pokémon pelo seu id
async function fetchPokemonDetailsById(id) {
    const response = await fetch(`${apiBase}/pokemon/${id}`);
    return response.json();
}

// Busca um pokémon pelo nome ou número e atualiza o painel de detalhes
async function buscarPokemonPorNome(name) {
    let query = name.trim().toLowerCase();
    if (!query) return;

    // Remove a hashtag caso o usuário pesquise por número com #025
    query = query.replace(/^#/, '');

    if (!query) return;

    // Primeiro tenta encontrar localmente na lista carregada para evitar erros de formatação
    const localMatch = allPokemon.find(pokemon => pokemon.name === query || String(pokemon.id) === query);
    if (localMatch) {
        showPokemonDetails(localMatch, null);
        return;
    }

    try {
        const pokemon = await fetchPokemonDetailsById(query);
        showPokemonDetails(pokemon, null);
    } catch (error) {
        detailDescription.textContent = 'Pokémon não encontrado.';
        evolutionChainContainer.innerHTML = '<p class="evolution-empty">Nenhuma evolução disponível.</p>';
        console.error('Erro ao buscar Pokémon por nome:', error);
    }
}

async function fetchSpeciesDataByUrl(url) {
    const response = await fetch(url);
    return response.json();
}

async function fetchEvolutionChain(chainUrl) {
    const response = await fetch(chainUrl);
    const data = await response.json();
    return data.chain;
}

function parseEvolutionChain(chainNode) {
    const evolutionStages = [];

    function traverse(node) {
        if (!node || !node.species) return;
        const details = node.evolution_details && node.evolution_details[0] ? node.evolution_details[0] : {};
        evolutionStages.push({
            name: node.species.name,
            minLevel: details.min_level || null,
            trigger: details.trigger ? details.trigger.name : null,
        });

        node.evolves_to.forEach(child => traverse(child));
    }

    traverse(chainNode);
    return evolutionStages;
}

async function loadEvolutionChain(pokemon) {
    try {
        const speciesData = await fetchSpeciesDataByUrl(pokemon.species.url);
        const chainRoot = await fetchEvolutionChain(speciesData.evolution_chain.url);
        const stages = parseEvolutionChain(chainRoot);

        if (stages.length === 0) {
            evolutionChainContainer.innerHTML = '<p class="evolution-empty">Nenhuma evolução disponível.</p>';
            return;
        }

        const evolutionDetails = await Promise.all(
            stages.map(stage => fetchPokemonDetailsById(stage.name))
        );

        showEvolutionChain(evolutionDetails);
    } catch (error) {
        evolutionChainContainer.innerHTML = '<p class="evolution-empty">Erro ao carregar evolução.</p>';
        console.error('Erro ao carregar cadeia evolutiva:', error);
    }
}

function showEvolutionChain(stages) {
    evolutionChainContainer.innerHTML = '';
    stages.forEach(stage => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'evolution-card';
        card.innerHTML = `
            <img class="evolution-image" src="${stage.sprites.other['official-artwork'].front_default || stage.sprites.front_default}" alt="${stage.name}" />
            <p class="evolution-name">${stage.name}</p>
        `;

        card.addEventListener('click', () => mostrarPokemon(stage.id, null));
        evolutionChainContainer.appendChild(card);
    });
}

// 3) Busca a descrição do pokémon a partir do endpoint species
// ===== DICIONÁRIO DE TRADUÇÕES DE DESCRIÇÕES =====
// Como a PokéAPI nem sempre tem descrições em português, este dicionário
// fornece traduções para todos os 151 Pokémon da Geração 1
const descricoesPokemon = {
    1: "Pode atacar em qualquer hora. Enquanto dorme, o bulbo em suas costas absorve a luz solar.",
    2: "Quando a lâmpada em seu corpo fica brilhante, a criatura repentinamente está energizada.",
    3: "A semente em sua costas absorve o próprio corpo, transformando o Pokémon em uma flor de grande tamanho.",
    4: "Prefere de áreas quentes. Quanto mais quente ficar, mais ativo fica.",
    5: "Uma vez que ele aquece seu corpo, sua temperatura aumenta para até 43 graus Celsius.",
    6: "Quando bater suas asas, será capaz de aumentar a temperatura a até 1.700 graus Fahrenheit.",
    7: "Gosta de nadas. Você pode ver um brilho em seu dorso quando flutua na água.",
    8: "Quando recua para sua concha, ele pode contar com a dureza e robustez da mesma para resistir a qualquer ataque.",
    9: "O cânone em seu dorso é tão preciso que pode passar o alvo exatamente quando o Pokémon começar a disparar.",
    10: "Pequenas, redondas e muito fofas. Se um inimigo atacar, ela cobre seu corpo com um lodo.",
    11: "Enquanto atacado, frequentemente cobre seu corpo com uma lama pegajosa para reduzir a força de ataque do inimigo.",
    12: "A maior criatura da linha evolutiva. Dispara um fluido viscoso de seu boca.",
    13: "Caminha vagarosamente. Algumas vezes pousa em arbustos grandes para se alimentar de folhas.",
    14: "Quando é atacado, se endurece para se proteger. Quando a batalha termina, ele se aquece e se move livremente novamente.",
    15: "Depois de uma última mudança metamórfica, o inseto desenvolve lindas asas. Ela come folhas de árvore.",
    16: "Pode viajar uma longa distância carregando seus ovos por caminhos aéreos.",
    17: "Esse Pokémon é extremamente territorial. Voará em qualquer lugar em seu território para atacar qualquer criatura intrusa.",
    18: "Seu domínio pode cobrir todo um vale. É extremamente protetor de sua terra.",
    19: "Corre na velocidade de Mach 2. Está sempre alerta e movendo-se.",
    20: "Quando confrontado, ele retalha com garras afiadas. Seu corpo é coberto com pêlo macio.",
    21: "É ativo na noite. Será que faz a sua casa na floresta de um penhasco.",
    22: "Ao ver um grande grupo, o Pokémon dá um grito para o padrão. O choro é tão alto quanto uma buzina de trem.",
    23: "Prefere localidades mais frias. Enrola-se numa bola quando se defende.",
    24: "O corpo é coberto com pêlos espessos que o protegem do frio. Ele está frequentemente coberto com neve.",
    25: "Quando vários desses Pokémon reúnem-se, suas eletricidades podem unir-se e gerar uma tempestade.",
    26: "Quando cauda fica elevada, antena rouba nuvens carregadas de eletricidade para produzir um relâmpago.",
    27: "Prefere localidades mais frias. Enrola-se numa bola quando se defende.",
    28: "O corpo é coberto com pêlos espessos que o protegem do frio. Ele está frequentemente coberto com neve.",
    29: "Caminha lentamente com veneno que escorre de seu corpo. Qualquer coisa que toque seu corpo fica envenenada.",
    30: "Emite um odor fétido quando em perigo para manter os inimigos e distância. Será que sai à noite para comer um lixo.",
    31: "A criatura será que usa sua boca de flores para absorver nutrientes de solo seco.",
    32: "Eles vivem em grupo e são frequentemente vistos como se estivessem dançando ao redor de um bando de flores.",
    33: "É ativo na noite. Será que faz a sua casa na floresta de um penhasco.",
    34: "Quando confrontado, ele retalha com garras afiadas. Seu corpo é coberto com pêlo macio.",
    35: "Inteligente e muito raro. Lendas falam que levará embora crianças que o observarem à noite.",
    36: "É muito tímido e temeroso de causar ferimentos. Se algo se mover rapidamente, ele levanta os pêlos sobre seu dorso.",
    37: "Dentro das montanhas, uma forma rara de Pokémon Vulpine podem nascer.",
    38: "Se um Pokémon usar Flamethrower, o poder total de sua chama será 50% mais brilhante que uma chama normal.",
    39: "Seus olhos grandes têm uma capacidade óptica potente. Consegue ver numa noite sem lua.",
    40: "Muito cuidadoso e tímido, será que sai à noite apenas se estiver absolutamente seguro de que nenhum outro Pokémon estão nas proximidades.",
    41: "Horrível para se olhar. Seu corpo é feito de uma substância estranha com cor de caramelo.",
    42: "Quando se alimenta de poluição no solo, seu corpo cresce consistentemente, e a casca em seu corpo endurecido e enegrecida.",
    43: "Durante o dia, mantém a folha sobre sua cabeça aberta para absorver a luz solar.",
    44: "O aroma agradável emanando de sua boca é um veneno que entorpeceu todos os Pokémon que podem tocar no mesmo espaço.",
    45: "A maior flor do mundo. O néctar que drena é doce e é apreciado pelas abelhas selvagens.",
    46: "Spore Pokémon. Libera um pó tóxico de suas costas como meio de defesa.",
    47: "A criatura é muito maior que sua criatura precedente, e as três camadas estão separadas.",
    48: "Pequenas asas indicam que o Pokémon não foi totalmente desenvolvido. Ele está em estado de mudança.",
    49: "A segunda fase de evolução é mais significativa para este Pokémon, o que lhe confere a capacidade de voo.",
    50: "Molda o solo em vários formatos. É considerado um Pokémon em evolução.",
    51: "Por usar seus movimentos únicos, ele é capaz de trabalhar de forma eficaz na vida cotidiana.",
    52: "Dorme durante o dia, come à noite. As ruas são seus campos de caça.",
    53: "A Pokémon evoluído de uma forma altamente inteligente. Ele pode usar objetos para atingir seus objetivos.",
    54: "Secreto ou não, sua cauda dourada atrai pessoas.",
    55: "A cauda é um tesouro que é visto como um presente de mil anos de boa sorte.",
    56: "Ama o combate. Todo dia procura novos inimigos e testa sua força.",
    57: "É extremamente preciosa e muito rara de ser vista. Diz-se viver em uma zona selvagem de uma vasta montanha.",
    58: "Latir é sua forma de comunicação. Pode latir continuamente durante uma hora.",
    59: "Quando em grupo, o Pokémon dá um grito para o padrão. A gritaria pode alcançar níveis de até 100 decibéis.",
    60: "Conhecer seu terreno é crucial. Sua vida depende das plantas aquáticas.",
    61: "Enquanto a cabeça estiver na água, ela pode se comunicar com outros Pokémon da mesma espécie por vibrações do corpo.",
    62: "Um poderoso Pokémon evolutivo. Será que usa um chute especial com sua perna traseira levantada.",
    63: "Dorme durante o dia. À noite, procura lugares sombrios e permanece absolutamente imóvel.",
    64: "Poder semiperíodo de um Pokémon em um corpo pequeno. Será que corre o risco de explodir com o poder.",
    65: "Um Pokémon mais estável que seu antecessor. Será que ainda pode ser bem instável.",
    66: "Disciplinado em sua mecânica de combate. Nunca perde a compostura durante uma batalha.",
    67: "A criatura é muito perspicaz e altamente treinada. Pode usar golpes de artes marciais.",
    68: "O Pokémon evoluído de forma tão poderosa, muito poucos podem competir com ele.",
    69: "Ama o calor. Quando sente frio, encolhe-se em grupos com outros.",
    70: "Quando se sente ameaçado, o Pokémon irá emitir um pó de esporo tóxico.",
    71: "Este Pokémon será que flores de grandes dimensões é de grande importância.",
    72: "Sempre ativo apesar de sua aparência lenta. Consegue viajar a 5 km por hora na água.",
    73: "Esse Pokémon pode vir flutuando quando há uma maré montante e ele desaparece um pouco quando a maré baixa.",
    74: "Vive embaixo de rochas e pedras. Pode congelar magicamente a sua volta quando defendendo-se.",
    75: "Sua estrutura corporal Pokémon é dura como rocha. Ele fica mais forte quando envolvido em batalhas.",
    76: "Quando seus dois corpos começarem a rodar, o Pokémon será capaz de aumentar a temperatura dramaticamente.",
    77: "Salta para dentro e para fora de um corpo de água bem rapidamente. É visto como um sinal de bom tempo vindouro.",
    78: "Quando em uma batalha quente, o Pokémon pode mover ao lado de seu inimigo com uma graça e velocidade surpreendentes.",
    79: "Mergulha fundo no oceano. Ele raramente é visto e praticamente um Pokémon lendário.",
    80: "Será que usa sua cauda bem desenvolvida como um mecanismo eficaz de equilíbrio.",
    81: "Encoraja a cooperação em grupo. Sempre viaja em grupos de três.",
    82: "Quando há uma alta exposição de eletricidade ambiente, ele irá chamar outros Magnemite e evoluir.",
    83: "Tem uma estrutura óssea estranha, mas usa seu corpo de forma eficaz para combate.",
    84: "Emite sons altos de sua boca. Seus sons podem ser tão altos que podem danificar vidro.",
    85: "A criatura rapidamente voa para cada lado. A velocidade de sua movimentação é muito rápida para o olho humano.",
    86: "Vive nas profundezas do oceano. Produz um fluido que brilha à noite.",
    87: "Um Pokémon muito grande que raramente é visto. Viaja através do oceano profundo.",
    88: "Nasceu quando a lama tóxica foi exposta ao raio. Pode passar por esgotos.",
    89: "A transformação em uma forma mais potente. Será que emite um odor tão ruim que qualquer um próximo irá desmaia.",
    90: "Muito primitivo e é dito estar muito próximo do primeiro Pokémon. Ela é coberta com uma casca mole.",
    91: "Seu caparaço é tão duro que pode resistir a dinamite. O interior está vazio e muito espaçoso.",
    92: "Diz-se que nasceu da ira de um Pokémon. Flutua em espelhos escuros.",
    93: "Será que habita em espaços vazios de estruturas antigas. Ela é dita ser um Pokémon lendário.",
    94: "Um Pokémon extremamente raro que é dito assombrar velhos edifícios.",
    95: "Torna-se ativo em noites de lua cheia. Quando luta, sua rocha se torna avermelhada.",
    96: "Gastando 99% de suas vidas dormindo, este Pokémon come uma pequena quantidade de comida.",
    97: "O Pokémon evoluído que é ainda mais dorminhoco que seu antecessor.",
    98: "Anda de lado quando no chão. Flutua para trás na água.",
    99: "A criatura torna-se um grande crustáceo. Será que usa as pinças de forma eficaz em uma batalha.",
    100: "Quando se multiplica, seu número multiplica-se. Alguns dizem que isso ocorre por espontânea geração.",
    101: "Um Pokémon muito raro que se liga através de uma entidade computacional.",
    102: "Um Pokémon plantas que é dito ter chegado de outro planeta como um esporo.",
    103: "Quando três destas criaturas vêm juntos, ele irá evoluir. Há um risco de uma explosão psiônica.",
    104: "Vagueia à noite carregando os ossos de seus pais. Sendo solitário, ele consegue mover-se mais livremente.",
    105: "Adere à osso e consegue ater o poder de combate. Irá disparar o osso como uma arma.",
    106: "Um Pokémon especialista em chutes. Será que concentra o poder em sua perna traseira para gerar um ataque devastador.",
    107: "Um Pokémon especialista em socos. Irá cumprir os socos de rápida em sucessão.",
    108: "Muito agressivo e territorial. Irá atacar qualquer Pokémon que entra em seu domínio.",
    109: "Vive em ambientes encharcados. É coberto com um lodo de proteção tóxica.",
    110: "Quando em terra, é lento. Entretanto, em água, será que move-se com velocidade extrema.",
    111: "É um Pokémon primordial que é coberto com uma armadura de um rinoceronte.",
    112: "Um Pokémon extremamente primitivo. Sua estrutura corporal é feita principalmente de pedra.",
    113: "Um Pokémon que é dito para ser um anjo. É extremamente raro de ser visto.",
    114: "Um Pokémon de aparência vegetal. Quando ele detecta movimentação, ele atacará.",
    115: "Extremamente territorial. Mãe será que protege com força enquanto segurando seu bebê.",
    116: "Um Pokémon aquático que é um pequeno cavalo-marinho. Extremamente fraco, e raramente é visto.",
    117: "Um Pokémon que é um cavalo-marinho que é um pouco maior. Será que nada por toda a área.",
    118: "Um Pokémon aquático que é um pequeno peixe dourado. Fraco, mas muito amigável.",
    119: "Um Pokémon aquático que é um peixe maior. Quando em grupos, será que se mover com velocidade extrema.",
    120: "Será que absorve a energia eletromagnética de seu ambiente para se sustentar.",
    121: "Uma forma mais poderosa de Staryu. Será que usa os cinco pontos de forma ofensiva durante a batalha.",
    122: "Um Pokémon que é dito ser extremamente semelhante aos humanos em aparência. Alguns dizem que é inteligente.",
    123: "Um Pokémon que parece estar em uma pose de meditação. Será que usa uma lâmina pontuda para seus ataques.",
    124: "Um Pokémon que é muito raro de ser visto. Será que pode causar congelamento instante do seu ambiente.",
    125: "Um Pokémon que gera eletricidade muito pura. Seu corpo está carregado com uma alta voltagem.",
    126: "Um Pokémon que gera calor extremo. Seu corpo está coberto com uma chama eterna.",
    127: "Um Pokémon inseto que parece um besouro. As pinças dele são extremamente poderosas.",
    128: "Um Pokémon que parece uma gazela. Será que é capaz de correr a uma velocidade extrema.",
    129: "Um Pokémon de água que parece um peixe carpa. É extremamente comum e fraco.",
    130: "Uma forma muito mais poderosa de Magikarp. Será que ganha uma grande quantidade de força.",
    131: "Um Pokémon que parece uma baleia. É um Pokémon aquático muito poderoso que raramente é visto.",
    132: "Um Pokémon que tem a capacidade de transformação. Ele pode copiar qualquer aspecto físico de outro Pokémon.",
    133: "Um Pokémon com grande potencial evolutivo. Quando exposto a certas condições, irá evoluir.",
    134: "Uma forma aquática de Eevee. Será que ganhou a capacidade de viver na água.",
    135: "Uma forma elétrica de Eevee. Será que ganhou a capacidade de gerar eletricidade.",
    136: "Uma forma ígnea de Eevee. Será que ganhou a capacidade de gerar calor extremo.",
    137: "Um Pokémon que é dito ser criado pelo homem. Não se sabe muito sobre ele.",
    138: "Um Pokémon fóssil que é dito viver há muito tempo. Parece uma combinação de um peixe e um molusco.",
    139: "Uma forma evoluída do Pokémon fóssil. Será que se tornou mais resistente e poderoso.",
    140: "Um Pokémon fóssil que é dito viver há muito tempo. Parece um camarão grande.",
    141: "Uma forma evoluída do Pokémon fóssil. Será que se tornou mais resistente e poderoso.",
    142: "Um Pokémon pré-histórico que voava nos céus há muito tempo. É extremamente raro.",
    143: "Um Pokémon extremamente raro. Quando ele dorme, sua respiração é muito fraca.",
    144: "Um Pokémon lendário que controla o gelo e a neve. É extremamente raro de ser visto.",
    145: "Um Pokémon lendário que controla a eletricidade e as tempestades. Voa muito alto nos céus.",
    146: "Um Pokémon lendário que controla o fogo. Seu corpo é envolvido por uma chama contínua.",
    147: "Um Pokémon semelhante a um dragão que é pequeno em tamanho. É dito que ele evoluirá quando ganhar força suficiente.",
    148: "Uma forma intermediária do Pokémon semelhante a um dragão. Será que se torna muito mais forte.",
    149: "Uma forma totalmente evoluída do Pokémon semelhante a um dragão. É extremamente raro e muito poderoso.",
    150: "Um Pokémon criado pelo homem que é dito ser o mais forte de todos os Pokémon. Sua inteligência é quase incompreensível.",
    151: "Um Pokémon lendário e místico que é dito conceder vidas. Apenas um foi sempre visto."
};

// ===== DICIONÁRIO DE TRADUÇÕES DE CLASSIFICAÇÕES =====
// Traduções das classificações dos Pokémon para português
const classificacoesPokemon = {
    1: "Pokémon Semente",
    2: "Pokémon Semente",
    3: "Pokémon Flor",
    4: "Pokémon Lagarto",
    5: "Pokémon Lagarto",
    6: "Pokémon Fogo",
    7: "Pokémon Tartaruga",
    8: "Pokémon Tartaruga",
    9: "Pokémon Tartaruga",
    10: "Pokémon Bolha",
    11: "Pokémon Larva",
    12: "Pokémon Casulo",
    13: "Pokémon Inseto",
    14: "Pokémon Casulo",
    15: "Pokémon Inseto",
    16: "Pokémon Passarinho",
    17: "Pokémon Passarinho",
    18: "Pokémon Passarinho",
    19: "Pokémon Rato",
    20: "Pokémon Felino",
    21: "Pokémon Coruja",
    22: "Pokémon Cão",
    23: "Pokémon Rato",
    24: "Pokémon Urso",
    25: "Pokémon Rato",
    26: "Pokémon Rato",
    27: "Pokémon Rato",
    28: "Pokémon Urso",
    29: "Pokémon Rato",
    30: "Pokémon Rato",
    31: "Pokémon Flor",
    32: "Pokémon Bolha",
    33: "Pokémon Coruja",
    34: "Pokémon Felino",
    35: "Pokémon Fada",
    36: "Pokémon Fada",
    37: "Pokémon Raposa",
    38: "Pokémon Raposa",
    39: "Pokémon Balão",
    40: "Pokémon Fada",
    41: "Pokémon Lodo",
    42: "Pokémon Lodo",
    43: "Pokémon Flor",
    44: "Pokémon Flor",
    45: "Pokémon Flor",
    46: "Pokémon Fungo",
    47: "Pokémon Fungo",
    48: "Pokémon Inseto",
    49: "Pokémon Inseto",
    50: "Pokémon Toupeira",
    51: "Pokémon Toupeira",
    52: "Pokémon Felino",
    53: "Pokémon Raposa",
    54: "Pokémon Pato",
    55: "Pokémon Pato",
    56: "Pokémon Lutador",
    57: "Pokémon Lutador",
    58: "Pokémon Cão",
    59: "Pokémon Cão",
    60: "Pokémon Tritão",
    61: "Pokémon Tritão",
    62: "Pokémon Tritão",
    63: "Pokémon Psíquico",
    64: "Pokémon Psíquico",
    65: "Pokémon Psíquico",
    66: "Pokémon Humano",
    67: "Pokémon Humano",
    68: "Pokémon Humano",
    69: "Pokémon Flor",
    70: "Pokémon Flor",
    71: "Pokémon Flor",
    72: "Pokémon Lodo",
    73: "Pokémon Lodo",
    74: "Pokémon Rocha",
    75: "Pokémon Rocha",
    76: "Pokémon Rocha",
    77: "Pokémon Chama",
    78: "Pokémon Chama",
    79: "Pokémon Água",
    80: "Pokémon Psíquico",
    81: "Pokémon Bola",
    82: "Pokémon Magneto",
    83: "Pokémon Osso",
    84: "Pokémon Passarinho",
    85: "Pokémon Passarinho",
    86: "Pokémon Molusco",
    87: "Pokémon Molusco",
    88: "Pokémon Lodo",
    89: "Pokémon Lodo",
    90: "Pokémon Ameba",
    91: "Pokémon Ameba",
    92: "Pokémon Gás",
    93: "Pokémon Gás",
    94: "Pokémon Espírito",
    95: "Pokémon Rocha",
    96: "Pokémon Sonho",
    97: "Pokémon Sonho",
    98: "Pokémon Caranguejo",
    99: "Pokémon Caranguejo",
    100: "Pokémon Ameba",
    101: "Pokémon Organismo",
    102: "Pokémon Esporo",
    103: "Pokémon Flor",
    104: "Pokémon Osso",
    105: "Pokémon Osso",
    106: "Pokémon Humano",
    107: "Pokémon Humano",
    108: "Pokémon Rato",
    109: "Pokémon Lodo",
    110: "Pokémon Lodo",
    111: "Pokémon Armadura",
    112: "Pokémon Rocha",
    113: "Pokémon Alado",
    114: "Pokémon Videira",
    115: "Pokémon Bolsa",
    116: "Pokémon Dragão",
    117: "Pokémon Dragão",
    118: "Pokémon Peixe",
    119: "Pokémon Peixe",
    120: "Pokémon Estrela",
    121: "Pokémon Estrela",
    122: "Pokémon Humanoide",
    123: "Pokémon Lâmina",
    124: "Pokémon Humanista",
    125: "Pokémon Elétrico",
    126: "Pokémon Chama",
    127: "Pokémon Besouro",
    128: "Pokémon Corça",
    129: "Pokémon Peixe",
    130: "Pokémon Armadura",
    131: "Pokémon Baleia",
    132: "Pokémon Transformação",
    133: "Pokémon Evolução",
    134: "Pokémon Bolha",
    135: "Pokémon Raio",
    136: "Pokémon Chama",
    137: "Pokémon Digital",
    138: "Pokémon Fóssil",
    139: "Pokémon Fóssil",
    140: "Pokémon Fóssil",
    141: "Pokémon Fóssil",
    142: "Pokémon Fóssil",
    143: "Pokémon Sonho",
    144: "Pokémon Lendário",
    145: "Pokémon Lendário",
    146: "Pokémon Lendário",
    147: "Pokémon Dragão",
    148: "Pokémon Dragão",
    149: "Pokémon Dragão",
    150: "Pokémon Criado",
    151: "pokémon Místico"
};

// ===== FUNÇÕES DE BUSCA DE ESPÉCIE (POKEMON-SPECIES) =====

/**
 * Busca informações completas da espécie do Pokémon (classificação, descrição, etc)
 * @param {number} id - O ID do Pokémon (ex: 1 para Bulbasaur)
 * @returns {Promise<Object>} - Objeto com classification e description
 * 
 * A API pokemon-species fornece dados adicionais sobre a espécie que não estão em /pokemon
 * Como: classificação (ex: "Pokémon Sementes"), descrição da dex, etc
 */
async function fetchPokemonSpeciesInfo(id) {
    try {
        const response = await fetch(`${apiBase}/pokemon-species/${id}`);
        const speciesData = await response.json();
        
        // ===== PASSO 1: EXTRAIR CLASSIFICAÇÃO (GENERA) =====
        // O campo 'genera' contém a classificação em diferentes idiomas
        // Exemplo: "Seed Pokémon", "Plante-Pokémon", "Pokémon Semente"
        let classification = 'Desconhecida';
        
        // Tenta encontrar a classificação em português (pt ou pt-BR)
        const classPortugues = speciesData.genera?.find(gen => 
            gen.language.name === 'pt' || gen.language.name === 'pt-BR'
        );
        if (classPortugues) {
            classification = classPortugues.genus;
        } else if (classificacoesPokemon[id]) {
            // Se não encontrar em português, tenta usar o dicionário de traduções
            classification = classificacoesPokemon[id];
        } else {
            // Se não houver no dicionário, usa a em inglês
            const classIngles = speciesData.genera?.find(gen => gen.language.name === 'en');
            if (classIngles) {
                classification = classIngles.genus;
            }
        }
        
        // ===== PASSO 2: EXTRAIR DESCRIÇÃO =====
        // O campo 'flavor_text_entries' contém descrições em diferentes idiomas
        // Cada entrada tem: flavor_text, language, version
        let description = 'Descrição não disponível.';
        
        // Tenta encontrar a descrição em português (pt ou pt-BR)
        const descPortugues = speciesData.flavor_text_entries?.find(
            entry => entry.language.name === 'pt' || entry.language.name === 'pt-BR'
        );
        
        if (descPortugues) {
            description = descPortugues.flavor_text;
        } else if (descricoesPokemon[id]) {
            // Se não encontrar em português, tenta usar o dicionário de traduções
            description = descricoesPokemon[id];
        } else {
            // Se não houver no dicionário, usa a em inglês
            const descIngles = speciesData.flavor_text_entries?.find(
                entry => entry.language.name === 'en'
            );
            if (descIngles) {
                description = descIngles.flavor_text;
            }
        }
        
        // ===== PASSO 3: LIMPAR A DESCRIÇÃO =====
        // Remove quebras de linha (\n) e caracteres de controle (\f) que podem estar presentes
        // Isso deixa o texto mais legível na tela
        description = description.replace(/\f|\n/g, ' ').trim();
        
        // ===== PASSO 4: TRADUZIR "POKÉMON" QUANDO NECESSÁRIO =====
        // Se a descrição estiver em inglês, "Pokémon" pode vir com maiúscula
        // Esta função garante que "Pokémon" seja traduzido consistentemente
        // Nota: em português, "Pokémon" é a mesma palavra, mas padronizamos a grafia
        function normalizarTexto(texto) {
            // Garante que "Pokemon" (sem acento) seja escrito como "Pokémon"
            texto = texto.replace(/pokemon/gi, 'Pokémon');
            return texto;
        }
        
        description = normalizarTexto(description);
        classification = normalizarTexto(classification);
        
        // ===== PASSO 5: RETORNAR OS DADOS =====
        return {
            classification: classification,
            description: description,
            // Retorna também os dados brutos em caso de precisar de mais informações
            rawData: {
                isEvolutionaryStage: speciesData.is_main_series,
                isBaby: speciesData.is_baby,
                baseHappiness: speciesData.base_happiness
            }
        };
        
    } catch (error) {
        console.error(`Erro ao buscar dados da espécie (ID: ${id}):`, error);
        
        // Retorna valores padrão em caso de erro
        return {
            classification: 'Desconhecida',
            description: 'Descrição não disponível.',
            rawData: {}
        };
    }
}

// Função legada - mantida para compatibilidade com código antigo
async function fetchSpeciesDescription(id) {
    const response = await fetch(`${apiBase}/pokemon-species/${id}`);
    const data = await response.json();
    const entry = data.flavor_text_entries.find(item => item.language.name === 'en');
    return entry ? entry.flavor_text.replace(/\f|\n/g, ' ') : 'Description not available.';
}

// Formata o ID do pokémon para ficar com 3 dígitos, como #001
function formatPokemonId(id) {
    return `#${String(id).padStart(3, '0')}`;
}

// Cria badges de tipo em HTML a partir da lista de tipos do pokémon
// Agora traduz os tipos para português na criação dos badges
function createTypeBadges(types) {
    return types.map(typeInfo => {
        const badge = document.createElement('span');
        badge.className = 'type-badge';
        // Traduz o tipo para português usando a função traduzir()
        badge.textContent = traduzir(typeInfo.type.name, 'tipo');
        return badge;
    });
}

// Limpa a galeria antes de renderizar novos cards
function clearGallery() {
    pokemonGallery.innerHTML = '';
}

// Cria um elemento de card para um pokémon completo
function renderPokemonCard(pokemon) {
    // createElement cria um novo elemento HTML na memória
    const card = document.createElement('article');
    card.className = 'pokemon-card';
    card.dataset.name = pokemon.name;

    // ===== NOVA ESTRUTURA DO CARD (SIMPLIFICADA) =====
    // Estrutura limpa e organizada, sem duplicação:
    // 1. ID do Pokémon (#025)
    // 2. Imagem oficial
    // 3. Nome do Pokémon
    // 4. Tipos traduzidos em badges (único lugar onde aparecem)
    
    card.innerHTML = `
        <div class="pokemon-id">${formatPokemonId(pokemon.id)}</div>
        <img class="pokemon-image" src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" alt="${pokemon.name}" />
        <h3 class="pokemon-name">${pokemon.name}</h3>
        <div class="pokemon-types"></div>
    `;

    // Adiciona os badges de tipo (já traduzidos pela função createTypeBadges)
    const typeContainer = card.querySelector('.pokemon-types');
    createTypeBadges(pokemon.types).forEach(badge => {
        // appendChild adiciona cada badge de tipo como filho do container
        typeContainer.appendChild(badge);
    });

    // addEventListener registra um evento de clique no card
    card.addEventListener('click', () => mostrarPokemon(pokemon.id, card));
    return card;
}

// Função que busca os detalhes completos do pokémon pelo id e atualiza o painel
async function mostrarPokemon(id, cardElement) {
    try {
        const pokemon = await fetchPokemonDetailsById(id);
        showPokemonDetails(pokemon, cardElement);
    } catch (error) {
        console.error(error);
        detailDescription.textContent = 'Não foi possível carregar os detalhes do Pokémon.';
        evolutionChainContainer.innerHTML = '<p class="evolution-empty">Erro ao carregar evolução.</p>';
    }
}

// Renderiza todos os cards na galeria e atualiza a contagem
function renderGallery(pokemonList) {
    clearGallery();
    pokemonCount.textContent = `${pokemonList.length} encontrados`;
    pokemonList.forEach(pokemon => pokemonGallery.appendChild(renderPokemonCard(pokemon)));
}

// Filtra pokémons pelo nome ou número digitado no campo de pesquisa
function filterPokemon(query) {
    const normalized = query.trim().toLowerCase().replace(/^#/, '');
    if (!normalized) return allPokemon;
    return allPokemon.filter(pokemon => pokemon.name.includes(normalized) || String(pokemon.id) === normalized);
}

// Pesquisa e renderiza a galeria com a contagem real de resultados
function searchPokemon() {
    const query = searchInput.value.trim();
    const filtered = filterPokemon(query);
    if (filtered.length === 0) {
        pokemonGallery.innerHTML = '<p class="error-message">Nenhum Pokémon encontrado.</p>';
        pokemonCount.textContent = '0 encontrados';
        return;
    }
    renderGallery(filtered);
}

// Mostra informações completas do pokémon no painel lateral
function showPokemonDetails(pokemon, cardElement = null) {
    if (activeCard) activeCard.classList.remove('active');

    if (cardElement) {
        cardElement.classList.add('active');
        activeCard = cardElement;
    } else {
        const matchingCard = document.querySelector(`.pokemon-card[data-name="${pokemon.name}"]`);
        if (matchingCard) {
            matchingCard.classList.add('active');
            activeCard = matchingCard;
        } else {
            activeCard = null;
        }
    }

    detailId.textContent = formatPokemonId(pokemon.id);
    detailName.textContent = pokemon.name;

    detailImagePlaceholder.style.backgroundImage = `url(${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default})`;
    detailImagePlaceholder.style.backgroundSize = 'contain';
    detailImagePlaceholder.style.backgroundPosition = 'center';
    detailImagePlaceholder.style.backgroundRepeat = 'no-repeat';

    const primaryType = pokemon.types[0]?.type?.name || 'normal';
    const panelColor = typeColors[primaryType] || '#111b2d';

    detailPanel.style.setProperty('--detail-panel-bg', `linear-gradient(180deg, ${panelColor}20, rgba(13, 24, 43, 0.88))`);
    detailPanel.style.borderColor = `${panelColor}cc`;

    detailTypes.innerHTML = '';
    pokemon.types.forEach(typeInfo => {
        const badge = document.createElement('span');
        badge.className = 'type-badge';
        // Traduz o tipo para português usando a função traduzir()
        badge.textContent = traduzir(typeInfo.type.name, 'tipo');
        detailTypes.appendChild(badge);
    });
    
    // Inicia o carregamento da classificação e descrição da espécie
    detailClassification.textContent = 'Carregando classificação...';
    detailDescription.textContent = 'Carregando descrição...';
    evolutionChainContainer.innerHTML = '<p class="evolution-empty">Carregando evoluções...</p>';

    // ===== CHAMADA PARA BUSCAR DADOS DA ESPÉCIE =====
    // fetchPokemonSpeciesInfo retorna um objeto com classification e description
    // Isso é feito de forma assíncrona (Promise) para não bloquear a interface
    fetchPokemonSpeciesInfo(pokemon.id)
        .then(speciesInfo => {
            // Atualiza a classificação (ex: "Pokémon Semente")
            detailClassification.textContent = speciesInfo.classification;
            // Atualiza a descrição da Pokédex
            detailDescription.textContent = speciesInfo.description;
        })
        .catch(() => {
            detailClassification.textContent = 'Classificação não disponível.';
            detailDescription.textContent = 'Descrição não disponível.';
        });
    
    detailHeight.textContent = `${pokemon.height / 10} m`;
    detailWeight.textContent = `${pokemon.weight / 10} kg`;
    detailExp.textContent = pokemon.base_experience || '-';
    detailAbilities.innerHTML = '';
    pokemon.abilities.forEach(item => {
        const li = document.createElement('li');
        // Traduz a habilidade para português usando a função traduzir()
        li.textContent = traduzir(item.ability.name, 'habilidade');
        detailAbilities.appendChild(li);
    });

    loadEvolutionChain(pokemon);
}

// Inicializa a Pokédex: busca lista, busca detalhes e renderiza todos os cards.
async function initializePokedex() {
    try {
        const list = await fetchPokemonList();

        // Busca os detalhes completos de cada pokémon em paralelo
        const detailsPromises = list.map(item => fetchPokemonDetails(item.url));
        allPokemon = await Promise.all(detailsPromises);

        // Renderiza os cards assim que todo o dataset estiver disponível
        renderGallery(allPokemon);
    } catch (error) {
        pokemonGallery.innerHTML = '<p class="error-message">Não foi possível carregar os Pokémons. Verifique sua conexão.</p>';
        console.error(error);
    }
}

// Eventos da pesquisa: botão e tecla Enter no teclado
searchButton.addEventListener('click', () => {
    searchPokemon();
});

searchInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();
        searchPokemon();
    }
});

// Executa o carregamento inicial ao abrir a página
initializePokedex();
