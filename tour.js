// Content of the planetarium: places, deep-sky objects, tour stops and meteor showers.
// Coordinates are J2000 right ascension and declination in degrees. Texts are [English, Spanish].

// name, latitude, longitude, time zone
const CITIES = `Accra,5.6,-0.19,Africa/Accra
Amsterdam,52.37,4.9,Europe/Amsterdam
Anchorage,61.22,-149.9,America/Anchorage
Athens,37.98,23.73,Europe/Athens
Auckland,-36.85,174.76,Pacific/Auckland
Bangkok,13.76,100.5,Asia/Bangkok
Barcelona,41.39,2.17,Europe/Madrid
Beijing,39.9,116.4,Asia/Shanghai
Berlin,52.52,13.4,Europe/Berlin
Bilbao,43.26,-2.93,Europe/Madrid
Bogotá,4.71,-74.07,America/Bogota
Brisbane,-27.47,153.03,Australia/Brisbane
Brussels,50.85,4.35,Europe/Brussels
Budapest,47.5,19.04,Europe/Budapest
Buenos Aires,-34.6,-58.38,America/Argentina/Buenos_Aires
Cairo,30.04,31.24,Africa/Cairo
Cape Town,-33.92,18.42,Africa/Johannesburg
Caracas,10.48,-66.9,America/Caracas
Chicago,41.88,-87.63,America/Chicago
Copenhagen,55.68,12.57,Europe/Copenhagen
Delhi,28.61,77.21,Asia/Kolkata
Denver,39.74,-104.99,America/Denver
Dubai,25.2,55.27,Asia/Dubai
Dublin,53.35,-6.26,Europe/Dublin
Helsinki,60.17,24.94,Europe/Helsinki
Hong Kong,22.32,114.17,Asia/Hong_Kong
Honolulu,21.31,-157.86,Pacific/Honolulu
Istanbul,41.01,28.98,Europe/Istanbul
Jakarta,-6.21,106.85,Asia/Jakarta
Jerusalem,31.77,35.21,Asia/Jerusalem
Las Palmas,28.12,-15.43,Atlantic/Canary
Lima,-12.05,-77.04,America/Lima
Lisbon,38.72,-9.14,Europe/Lisbon
London,51.51,-0.13,Europe/London
Los Angeles,34.05,-118.24,America/Los_Angeles
Madrid,40.42,-3.7,Europe/Madrid
Málaga,36.72,-4.42,Europe/Madrid
Manila,14.6,120.98,Asia/Manila
Melbourne,-37.81,144.96,Australia/Melbourne
Mexico City,19.43,-99.13,America/Mexico_City
Miami,25.76,-80.19,America/New_York
Montevideo,-34.9,-56.16,America/Montevideo
Moscow,55.76,37.62,Europe/Moscow
Mumbai,19.08,72.88,Asia/Kolkata
Nairobi,-1.29,36.82,Africa/Nairobi
New York,40.71,-74.01,America/New_York
Oslo,59.91,10.75,Europe/Oslo
Palma,39.57,2.65,Europe/Madrid
Paris,48.86,2.35,Europe/Paris
Perth,-31.95,115.86,Australia/Perth
Prague,50.08,14.44,Europe/Prague
Quito,-0.18,-78.47,America/Guayaquil
Reykjavik,64.15,-21.94,Atlantic/Reykjavik
Rome,41.9,12.5,Europe/Rome
Santiago,-33.45,-70.67,America/Santiago
São Paulo,-23.55,-46.63,America/Sao_Paulo
Seattle,47.61,-122.33,America/Los_Angeles
Seoul,37.57,126.98,Asia/Seoul
Seville,37.39,-5.98,Europe/Madrid
Singapore,1.35,103.82,Asia/Singapore
Stockholm,59.33,18.07,Europe/Stockholm
Sydney,-33.87,151.21,Australia/Sydney
Tokyo,35.68,139.69,Asia/Tokyo
Toronto,43.65,-79.38,America/Toronto
Tromsø,69.65,18.96,Europe/Oslo
Valencia,39.47,-0.38,Europe/Madrid
Vancouver,49.28,-123.12,America/Vancouver
Vienna,48.21,16.37,Europe/Vienna
Warsaw,52.23,21.01,Europe/Warsaw
Zaragoza,41.65,-0.89,Europe/Madrid
Sóller,39.766,2.715,Europe/Madrid
Valldemossa,39.711,2.622,Europe/Madrid
Lluc,39.822,2.885,Europe/Madrid
Inca,39.721,2.911,Europe/Madrid
Manacor,39.57,3.209,Europe/Madrid
Alcúdia,39.853,3.121,Europe/Madrid
Andratx,39.575,2.42,Europe/Madrid
Campos,39.431,3.019,Europe/Madrid`.split('\n').map(l => { const [name, a, o, tz] = l.split(','); return { name, lat: +a, lon: +o, tz }; });
const CITY_ES = { Athens: 'Atenas', Beijing: 'Pekín', Berlin: 'Berlín', Brussels: 'Bruselas', Cairo: 'El Cairo', 'Cape Town': 'Ciudad del Cabo', Copenhagen: 'Copenhague', Dubai: 'Dubái', Dublin: 'Dublín', Istanbul: 'Estambul', Jakarta: 'Yakarta', Jerusalem: 'Jerusalén', Lisbon: 'Lisboa', London: 'Londres', 'Los Angeles': 'Los Ángeles', 'Mexico City': 'Ciudad de México', Moscow: 'Moscú', 'New York': 'Nueva York', Paris: 'París', Prague: 'Praga', Reykjavik: 'Reikiavik', Rome: 'Roma', Seoul: 'Seúl', Seville: 'Sevilla', Singapore: 'Singapur', Stockholm: 'Estocolmo', Sydney: 'Sídney', Tokyo: 'Tokio', Vienna: 'Viena', Warsaw: 'Varsovia' };

const STAR_ES = { Sirius: 'Sirio', Canopus: 'Canopo', Arcturus: 'Arturo', 'Rigil Kentaurus': 'Alfa Centauri', Procyon: 'Proción', Aldebaran: 'Aldebarán', Spica: 'Espiga', Pollux: 'Pólux', Castor: 'Cástor', Regulus: 'Régulo', Polaris: 'Estrella Polar' };

// names, kind, ra, dec, magnitude, apparent size in degrees, note
const DSOS = [
  [['Andromeda Galaxy', 'Galaxia de Andrómeda'], 'galaxy', 'M31', 10.68, 41.27, 3.4, 2.4, ['The nearest large galaxy, about 2.5 million light-years away.', 'La gran galaxia más cercana, a unos 2,5 millones de años luz.']],
  [['Triangulum Galaxy', 'Galaxia del Triángulo'], 'galaxy', 'M33', 23.46, 30.66, 5.7, .9, ['A spiral seen face-on, best in binoculars under a dark sky.', 'Una espiral vista de frente, mejor con prismáticos y cielo oscuro.']],
  [['Pleiades', 'Pléyades'], 'open', 'M45', 56.75, 24.12, 1.6, 1.8, ['A young cluster about 440 light-years away.', 'Un cúmulo joven a unos 440 años luz.']],
  [['Orion Nebula', 'Nebulosa de Orión'], 'nebula', 'M42', 83.82, -5.39, 4, .9, ['A stellar nursery about 1,300 light-years away.', 'Una cuna de estrellas a unos 1.300 años luz.']],
  [['Double Cluster', 'Cúmulo Doble'], 'open', 'NGC 869', 34.75, 57.14, 3.7, .9, ['Two clusters side by side, about 7,500 light-years away.', 'Dos cúmulos juntos, a unos 7.500 años luz.']],
  [['Beehive Cluster', 'Cúmulo del Pesebre'], 'open', 'M44', 130.1, 19.67, 3.1, 1.4, ['A hazy patch to the eye that binoculars split into dozens of stars.', 'Una mancha borrosa a simple vista que los prismáticos separan en decenas de estrellas.']],
  [['Hercules Cluster', 'Cúmulo de Hércules'], 'globular', 'M13', 250.42, 36.46, 5.8, .33, ['A ball of several hundred thousand stars.', 'Una bola de varios cientos de miles de estrellas.']],
  [['Omega Centauri', 'Omega Centauri'], 'globular', 'NGC 5139', 201.7, -47.48, 3.7, .6, ['The largest globular cluster in the Milky Way.', 'El mayor cúmulo globular de la Vía Láctea.']],
  [['47 Tucanae', '47 Tucanae'], 'globular', 'NGC 104', 6.02, -72.08, 4, .6, ['The second brightest globular cluster in the sky.', 'El segundo cúmulo globular más brillante del cielo.']],
  [['Large Magellanic Cloud', 'Gran Nube de Magallanes'], 'galaxy', '', 80.89, -69.76, .9, 8, ['A companion galaxy about 160,000 light-years away.', 'Una galaxia compañera a unos 160.000 años luz.']],
  [['Small Magellanic Cloud', 'Pequeña Nube de Magallanes'], 'galaxy', '', 13.19, -72.83, 2.7, 4, ['A companion galaxy about 200,000 light-years away.', 'Una galaxia compañera a unos 200.000 años luz.']],
  [['Carina Nebula', 'Nebulosa de Carina'], 'nebula', 'NGC 3372', 161.26, -59.87, 1, 2, ['Larger and brighter than the Orion Nebula, in the southern Milky Way.', 'Mayor y más brillante que la de Orión, en la Vía Láctea austral.']],
  [['Lagoon Nebula', 'Nebulosa de la Laguna'], 'nebula', 'M8', 270.9, -24.38, 5, 1.2, ['A glowing cloud in the direction of the centre of the Milky Way.', 'Una nube brillante en dirección al centro de la Vía Láctea.']],
  [['Ptolemy Cluster', 'Cúmulo de Ptolomeo'], 'open', 'M7', 268.46, -34.79, 3.3, 1.3, ['Known since antiquity, near the Scorpion\'s sting.', 'Conocido desde la Antigüedad, junto al aguijón del Escorpión.']]
];
const KINDS = { galaxy: ['Galaxy', 'Galaxia'], open: ['Open cluster', 'Cúmulo abierto'], globular: ['Globular cluster', 'Cúmulo globular'], nebula: ['Nebula', 'Nebulosa'] };

// names, peak month, peak day, ra, dec, ideal hourly rate, note
const SHOWERS = [
  [['Quadrantids', 'Cuadrántidas'], 1, 3, 230, 49, 110, ['The peak lasts only a few hours, so timing matters.', 'El máximo dura solo unas horas, así que importa acertar el momento.']],
  [['Lyrids', 'Líridas'], 4, 22, 271, 34, 18, ['They are crumbs from Comet Thatcher.', 'Son migajas del cometa Thatcher.']],
  [['Eta Aquariids', 'Eta Acuáridas'], 5, 6, 338, -1, 50, ['They are fast meteors shed by Halley\'s Comet.', 'Son meteoros rápidos que suelta el cometa Halley.']],
  [['Southern Delta Aquariids', 'Delta Acuáridas australes'], 7, 30, 340, -16, 25, ['Many are faint, so a dark sky helps.', 'Muchas son débiles, así que ayuda un cielo oscuro.']],
  [['Perseids', 'Perseidas'], 8, 12, 48, 58, 100, ['They come from Comet Swift–Tuttle and are often bright.', 'Vienen del cometa Swift–Tuttle y a menudo son brillantes.']],
  [['Orionids', 'Oriónidas'], 10, 21, 95, 16, 20, ['They are fast meteors shed by Halley\'s Comet.', 'Son meteoros rápidos que suelta el cometa Halley.']],
  [['Leonids', 'Leónidas'], 11, 17, 152, 22, 15, ['They are the fastest of the well-known showers.', 'Son las más rápidas de las lluvias conocidas.']],
  [['Geminids', 'Gemínidas'], 12, 14, 112, 33, 150, ['They come from an asteroid, Phaethon, not a comet.', 'Vienen de un asteroide, Faetón, y no de un cometa.']],
  [['Ursids', 'Úrsidas'], 12, 22, 217, 76, 10, ['They come from Comet Tuttle and quietly close the year.', 'Vienen del cometa Tuttle y cierran el año con discreción.']]
];

// Tour stops: w = preference, fov = width of view in degrees, cons = figures to light up, faint = hurt by moonlight
const EYE = ['Naked eye', 'A simple vista'];
const STOPS = [
  { id: 'orion', title: ['Orion, the hunter', 'Orión, el cazador'], ra: 83.8, dec: -1, w: 1.5, fov: 48, cons: ['Ori'], see: EYE, text: [
    'Find three stars in a short, straight row: that is the belt. On one side glows orange Betelgeuse, a swollen star near the end of its life. On the other is blue-white Rigel, far hotter. The hazy patch in the sword by the belt is the Orion Nebula, about 1,300 light-years away, where stars are forming.',
    'Busca tres estrellas en una fila corta y recta: es el cinturón. A un lado brilla Betelgeuse, anaranjada, una estrella hinchada cerca del final de su vida. Al otro está Rigel, blanca azulada y mucho más caliente. La mancha borrosa de la espada, junto al cinturón, es la Nebulosa de Orión, a unos 1.300 años luz, donde se están formando estrellas.'] },
  { id: 'taurus', title: ['The Bull and the Pleiades', 'El Toro y las Pléyades'], ra: 62, dec: 20, w: 1.35, fov: 42, cons: ['Tau'], see: ['Naked eye, lovely in binoculars', 'A simple vista, precioso con prismáticos'], text: [
    'A V of stars makes the Bull\'s face, with orange Aldebaran as its eye. Close by are the Pleiades, a tight little cluster about 440 light-years away. Count the stars you can see in it. Most people manage six.',
    'Una V de estrellas forma la cara del Toro, con la anaranjada Aldebarán como ojo. Muy cerca están las Pléyades, un cúmulo pequeño y apretado a unos 440 años luz. Cuenta las estrellas que ves en él. La mayoría de la gente llega a seis.'] },
  { id: 'andromeda', title: ['The Andromeda Galaxy', 'La galaxia de Andrómeda'], ra: 10.68, dec: 41.27, w: 1.3, fov: 45, cons: ['And', 'Cas'], faint: 1, see: ['Binoculars, or the naked eye in the dark', 'Prismáticos, o a simple vista con cielo oscuro'], text: [
    'The faint smudge beside Andromeda\'s chain of stars is a whole galaxy, about 2.5 million light-years away. It is the most distant thing most people ever see without a telescope. The light reaching you left before our species existed.',
    'La mancha tenue junto a la cadena de estrellas de Andrómeda es una galaxia entera, a unos 2,5 millones de años luz. Es lo más lejano que casi todo el mundo llega a ver sin telescopio. La luz que te llega salió antes de que existiera nuestra especie.'] },
  { id: 'dipper', title: ['The Big Dipper and the North Star', 'El Carro y la Estrella Polar'], ra: 180, dec: 72, w: 1.1, fov: 65, cons: ['UMa', 'UMi'], see: EYE, minLat: 20, text: [
    'The two stars at the end of the Dipper\'s bowl, Merak and Dubhe, point to Polaris. Polaris sits almost exactly over the North Pole, so it stays put all night while everything else turns around it. Turn on star trails and watch.',
    'Las dos estrellas del extremo del Carro, Merak y Dubhe, apuntan a la Polar. La Polar está casi justo encima del polo norte, así que no se mueve en toda la noche mientras lo demás gira a su alrededor. Activa las estelas y míralo.'] },
  { id: 'cassiopeia', title: ['Cassiopeia', 'Casiopea'], ra: 22, dec: 59.5, w: .95, fov: 38, cons: ['Cas', 'Per'], see: ['Naked eye, then binoculars', 'A simple vista, luego con prismáticos'], text: [
    'Five bright stars make a W, or an M, depending on the hour. The Milky Way runs right behind them. Sweep binoculars from the W towards Perseus to find the Double Cluster, two knots of young stars side by side.',
    'Cinco estrellas brillantes forman una W, o una M, según la hora. La Vía Láctea pasa justo por detrás. Barre con prismáticos desde la W hacia Perseo y encontrarás el Cúmulo Doble, dos grupos de estrellas jóvenes, uno junto al otro.'] },
  { id: 'triangle', title: ['The Summer Triangle', 'El Triángulo de Verano'], ra: 298, dec: 28, w: 1.2, fov: 80, cons: ['Lyr', 'Cyg', 'Aql'], see: EYE, text: [
    'Vega, Deneb and Altair are the brightest stars of three different constellations. Vega and Altair are neighbours, 25 and 17 light-years away. Deneb looks dimmest of the three only because it is so far off, probably well over a thousand light-years.',
    'Vega, Deneb y Altair son las estrellas más brillantes de tres constelaciones distintas. Vega y Altair son vecinas, a 25 y 17 años luz. Deneb parece la más débil de las tres solo porque está lejísimos, probablemente a bastante más de mil años luz.'] },
  { id: 'sirius', title: ['Sirius', 'Sirio'], ra: 101.29, dec: -16.72, w: 1.2, fov: 45, cons: ['CMa'], see: EYE, text: [
    'This is the brightest star in the night sky, partly because it is close: 8.6 light-years. Orion\'s belt points towards it. When Sirius is low, our air splits its light and it flashes red, green and blue.',
    'Es la estrella más brillante del cielo nocturno, en parte porque está cerca: a 8,6 años luz. El cinturón de Orión apunta hacia ella. Cuando está baja, el aire descompone su luz y destella en rojo, verde y azul.'] },
  { id: 'gemini', title: ['Gemini, the twins', 'Géminis, los gemelos'], ra: 109, dec: 25, w: .95, fov: 42, cons: ['Gem'], see: EYE, text: [
    'Castor and Pollux, the twins\' heads, sit side by side. Look from one to the other: Pollux is brighter and warmer in colour. Castor seems to be one star but is really six, bound together by gravity.',
    'Cástor y Pólux, las cabezas de los gemelos, están una junto a otra. Compáralas: Pólux es más brillante y de color más cálido. Cástor parece una sola estrella, pero en realidad son seis, unidas por la gravedad.'] },
  { id: 'auriga', title: ['Capella', 'Capella'], ra: 82, dec: 42, w: .9, fov: 40, cons: ['Aur'], see: EYE, text: [
    'This golden light is mostly two giant suns, 43 light-years away, that circle each other every 104 days. They are too close together to separate by eye. The rest of Auriga makes a lopsided ring of stars beside it.',
    'Esta luz dorada son sobre todo dos soles gigantes, a 43 años luz, que giran uno alrededor del otro cada 104 días. Están demasiado juntos para separarlos a ojo. El resto de Auriga forma a su lado un anillo irregular de estrellas.'] },
  { id: 'leo', title: ['Leo, the lion', 'Leo, el león'], ra: 162, dec: 17, w: 1, fov: 48, cons: ['Leo'], see: EYE, text: [
    'A backwards question mark of stars draws the lion\'s mane, with Regulus as the dot. Regulus is 79 light-years away and spins so fast that it bulges at the waist.',
    'Un signo de interrogación al revés dibuja la melena del león, con Régulo como punto. Régulo está a 79 años luz y gira tan deprisa que se abomba por la cintura.'] },
  { id: 'bootes', title: ['Arcturus', 'Arturo'], ra: 216, dec: 26, w: 1, fov: 50, cons: ['Boo'], see: EYE, text: [
    'Follow the curve of the Big Dipper\'s handle and you arrive at Arcturus, an orange giant 37 light-years away. It is the brightest star in the northern half of the sky. The rest of Boötes looks like a kite flying from it.',
    'Sigue la curva de la lanza del Carro y llegas a Arturo, una gigante naranja a 37 años luz. Es la estrella más brillante de la mitad norte del cielo. El resto del Boyero parece una cometa que sale volando de ella.'] },
  { id: 'virgo', title: ['Spica', 'Espiga'], ra: 201.3, dec: -11.16, w: .8, fov: 50, cons: ['Vir'], see: EYE, text: [
    'Spica is two hot blue stars, about 250 light-years away and so close together that they whirl around each other in four days. The curve from the Big Dipper\'s handle through Arcturus carries on to here.',
    'Espiga son dos estrellas azules muy calientes, a unos 250 años luz y tan juntas que giran una alrededor de la otra en cuatro días. La curva que va de la lanza del Carro a Arturo continúa hasta aquí.'] },
  { id: 'scorpius', title: ['Scorpius', 'Escorpio'], ra: 253, dec: -32, w: 1.35, fov: 52, cons: ['Sco'], see: EYE, text: [
    'Few constellations look so much like their name. Red Antares is the heart, and a long hook of stars curls to the sting. Put Antares where our Sun is and it would swallow the orbit of Mars.',
    'Pocas constelaciones se parecen tanto a su nombre. La roja Antares es el corazón, y un largo gancho de estrellas se curva hasta el aguijón. Si pusieras Antares en el lugar del Sol, se tragaría la órbita de Marte.'] },
  { id: 'sagittarius', title: ['The centre of the Milky Way', 'El centro de la Vía Láctea'], ra: 274, dec: -28, w: 1.25, fov: 50, cons: ['Sgr'], faint: 1, see: ['Naked eye in the dark', 'A simple vista con cielo oscuro'], text: [
    'The bright stars of Sagittarius make a teapot. The centre of our galaxy lies just off its spout, about 26,000 light-years away, hidden behind dust. The glow here is the combined light of countless stars.',
    'Las estrellas brillantes de Sagitario forman una tetera. El centro de nuestra galaxia queda junto al pitorro, a unos 26.000 años luz, oculto tras el polvo. El resplandor de esta zona es la luz sumada de incontables estrellas.'] },
  { id: 'crux', title: ['The Southern Cross', 'La Cruz del Sur'], ra: 196, dec: -60.5, w: 1.45, fov: 42, cons: ['Cru', 'Cen'], see: EYE, text: [
    'The smallest constellation is also one of the most useful. Extend its long axis about four and a half times and you reach the south pole of the sky. Of the two bright Pointers beside it, the brighter is Alpha Centauri, the nearest star system to the Sun.',
    'La constelación más pequeña es también una de las más útiles. Prolonga su eje largo unas cuatro veces y media y llegas al polo sur del cielo. De las dos estrellas brillantes que la señalan, la más brillante es Alfa Centauri, el sistema estelar más cercano al Sol.'] },
  { id: 'clouds', title: ['The Magellanic Clouds', 'Las Nubes de Magallanes'], ra: 48, dec: -73, w: 1.3, fov: 50, cons: [], faint: 1, see: ['Naked eye in the dark', 'A simple vista con cielo oscuro'], text: [
    'These two patches look like torn-off scraps of the Milky Way. They are separate small galaxies, about 160,000 and 200,000 light-years away, and the south has by far the best view of them.',
    'Estas dos manchas parecen jirones arrancados de la Vía Láctea. Son galaxias pequeñas e independientes, a unos 160.000 y 200.000 años luz, y desde el sur se ven mucho mejor que desde ningún otro sitio.'] },
  { id: 'canopus', title: ['Canopus', 'Canopo'], ra: 95.99, dec: -52.7, w: .95, fov: 48, cons: ['Car'], see: EYE, text: [
    'The second brightest star of the night sky is about 310 light-years away. It looks fainter than Sirius only because of the distance: it gives off hundreds of times more light. Spacecraft have long used it to work out which way they face.',
    'La segunda estrella más brillante de la noche está a unos 310 años luz. Parece más débil que Sirio solo por la distancia: emite cientos de veces más luz. Las naves espaciales la usan desde hace décadas para orientarse.'] },
  { id: 'hercules', title: ['Hercules and its cluster', 'Hércules y su cúmulo'], ra: 252, dec: 33, w: .9, fov: 40, cons: ['Her'], faint: 1, see: ['Binoculars or a small telescope', 'Prismáticos o un telescopio pequeño'], text: [
    'Four stars make a lopsided square called the Keystone. Along one side is M13, a ball of several hundred thousand stars, more than 20,000 light-years away. Binoculars show a round smudge. A telescope begins to split it into stars.',
    'Cuatro estrellas forman un cuadrado torcido, la Piedra Angular. En uno de sus lados está M13, una bola de varios cientos de miles de estrellas a más de 20.000 años luz. Con prismáticos es una mancha redonda. Un telescopio empieza a separarla en estrellas.'] },
  { id: 'pegasus', title: ['The Great Square of Pegasus', 'El Gran Cuadrado de Pegaso'], ra: 352, dec: 21, w: .9, fov: 50, cons: ['Peg'], see: EYE, text: [
    'Four stars mark out a big, nearly empty square. One corner, Alpheratz, officially belongs to Andromeda. Count the stars you can see inside: the fewer you find, the brighter your local sky.',
    'Cuatro estrellas marcan un cuadrado grande y casi vacío. Una esquina, Alpheratz, pertenece oficialmente a Andrómeda. Cuenta las estrellas que ves dentro: cuantas menos encuentres, más contaminación lumínica tienes.'] },
  { id: 'fomalhaut', title: ['Fomalhaut', 'Fomalhaut'], ra: 344.41, dec: -29.62, w: .8, fov: 50, cons: ['PsA'], see: EYE, text: [
    'One bright star alone in a dull stretch of sky, 25 light-years away. It is young, and wide belts of dust still circle it.',
    'Una estrella brillante y solitaria en una zona apagada del cielo, a 25 años luz. Es joven, y todavía la rodean anchos cinturones de polvo.'] }
];

// zoom = telescope field of view in degrees
const PLANETS = {
  Mercury: { see: ['Naked eye, low in twilight', 'A simple vista, bajo en el crepúsculo'], zoom: .012, text: ['The innermost planet never strays far from the Sun, so it shows only briefly in twilight. Catching it is a small achievement.', 'El planeta más interior nunca se aleja mucho del Sol, así que solo asoma un rato en el crepúsculo. Cazarlo tiene su mérito.'] },
  Venus: { see: EYE, zoom: .03, text: ['Only the Sun and Moon outshine it. Unbroken cloud reflects most of the sunlight that hits it. A small telescope shows phases like the Moon\'s.', 'Solo el Sol y la Luna brillan más. Sus nubes, sin un solo claro, reflejan la mayor parte de la luz solar. Un telescopio pequeño muestra fases como las de la Luna.'] },
  Mars: { see: EYE, zoom: .012, text: ['Look for a steady orange light. The colour is rust: iron oxide in its dust. Earth overtakes Mars about every 26 months, and it is much brighter around those dates.', 'Busca una luz anaranjada y fija. El color es óxido de hierro en su polvo. La Tierra adelanta a Marte cada 26 meses más o menos, y en esas fechas brilla mucho más.'] },
  Jupiter: { see: ['Naked eye, moons in binoculars', 'A simple vista, lunas con prismáticos'], zoom: .3, text: ['Steady, cream-white and brighter than any star. Hold binoculars still and you can catch up to four moons beside it, the ones Galileo saw in 1610. They change places from night to night.', 'Fijo, de color crema y más brillante que cualquier estrella. Con prismáticos bien quietos verás hasta cuatro lunas a su lado, las que vio Galileo en 1610. Cambian de sitio de una noche a otra.'] },
  Saturn: { see: ['Naked eye, rings in a telescope', 'A simple vista, anillos con telescopio'], zoom: .03, text: ['A calm, pale-gold light that hardly twinkles. Any small telescope at about 25 times magnification shows the rings, which are mostly ice.', 'Una luz tranquila, dorado pálido, que apenas titila. Cualquier telescopio pequeño a unos 25 aumentos muestra los anillos, que son casi todo hielo.'] }
};
const BODY_ES = { Sun: 'Sol', Moon: 'Luna', Mercury: 'Mercurio', Venus: 'Venus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Neptuno' };
