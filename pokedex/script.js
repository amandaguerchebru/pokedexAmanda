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
    const query = name.trim().toLowerCase();
    if (!query) return;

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
function createTypeBadges(types) {
    return types.map(typeInfo => {
        const badge = document.createElement('span');
        badge.className = 'type-badge';
        badge.textContent = typeInfo.type.name;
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

    card.innerHTML = `
        <div class="card-top">
            <span>${formatPokemonId(pokemon.id)}</span>
            <span>${pokemon.types.map(t => t.type.name).join(', ')}</span>
        </div>
        <img class="pokemon-image" src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" alt="${pokemon.name}" />
        <h3 class="pokemon-name">${pokemon.name}</h3>
        <div class="pokemon-types"></div>
    `;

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
    const normalized = query.trim().toLowerCase();
    if (!normalized) return allPokemon;
    return allPokemon.filter(pokemon => pokemon.name.includes(normalized) || String(pokemon.id).includes(normalized));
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
    createTypeBadges(pokemon.types).forEach(badge => detailTypes.appendChild(badge));
    detailHeight.textContent = `${pokemon.height / 10} m`;
    detailWeight.textContent = `${pokemon.weight / 10} kg`;
    detailExp.textContent = pokemon.base_experience || '-';
    detailAbilities.innerHTML = '';
    pokemon.abilities.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item.ability.name;
        detailAbilities.appendChild(li);
    });

    detailDescription.textContent = 'Carregando descrição...';
    evolutionChainContainer.innerHTML = '<p class="evolution-empty">Carregando evoluções...</p>';

    fetchSpeciesDescription(pokemon.id)
        .then(text => {
            detailDescription.textContent = text;
        })
        .catch(() => {
            detailDescription.textContent = 'Description not available.';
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
    buscarPokemonPorNome(searchInput.value);
});

searchInput.addEventListener('keypress', event => {
    if (event.key === 'Enter') {
        buscarPokemonPorNome(searchInput.value);
    }
});

// Executa o carregamento inicial ao abrir a página
initializePokedex();
