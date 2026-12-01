export const BRAZILIAN_CAPITALS = [
    'Rio Branco', 'Maceió', 'Macapá', 'Manaus', 'Salvador', 'Fortaleza', 'Brasília', 'Vitória', 'Goiânia',
    'São Luís', 'Cuiabá', 'Campo Grande', 'Belo Horizonte', 'Belém', 'João Pessoa', 'Curitiba', 'Recife',
    'Teresina', 'Rio de Janeiro', 'Natal', 'Porto Alegre', 'Porto Velho', 'Boa Vista', 'Florianópolis',
    'São Paulo', 'Aracaju', 'Palmas'
];

/** Cidade exibida quando não é possível descobrir a localização do usuário por nenhum meio. */
export const DEFAULT_CITY = 'São Paulo';

/**
 * Fusos do Brasil cujo identificador IANA não é o nome de uma cidade conhecida
 * pela API de clima (ex.: "America/Bahia") ou perde o acento ao ser convertido.
 */
export const TIMEZONE_CITY_OVERRIDES: Record<string, string> = {
    'America/Sao_Paulo': 'São Paulo',
    'America/Bahia': 'Salvador',
    'America/Belem': 'Belém',
    'America/Maceio': 'Maceió',
    'America/Cuiaba': 'Cuiabá',
    'America/Santarem': 'Santarém',
    'America/Araguaina': 'Araguaína',
    'America/Eirunepe': 'Eirunepé',
    'America/Noronha': 'Fernando de Noronha',
    'America/Argentina/Buenos_Aires': 'Buenos Aires',
    'Asia/Calcutta': 'Kolkata',
    'Asia/Katmandu': 'Kathmandu',
    'Asia/Saigon': 'Ho Chi Minh City',
    'Asia/Rangoon': 'Yangon',
    'Europe/Kiev': 'Kyiv',
};
