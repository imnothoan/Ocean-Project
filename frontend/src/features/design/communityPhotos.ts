type DirectoryPhoto = { source: number; credit?: string; original?: string };
const photos: Record<string, DirectoryPhoto> = {
  'cleanup-beach': { source: require('../../../assets/figma/mobile/efaeb.jpg') },
  'ocean-waves': { source: require('../../../assets/figma/mobile/e8ade.svg') },
  'green-turtle': {
    source: require('../../../assets/community/green-turtle.jpg'),
    credit: "Charles J. Sharp · CC BY-SA 4.0",
    original: "https://commons.wikimedia.org/wiki/File:Green_sea_turtle_(Chelonia_mydas)_Moorea.jpg",
  },
  'marine-debris': {
    source: require('../../../assets/community/marine-debris.jpg'),
    credit: "USFWS Pacific · Public domain",
    original: "https://commons.wikimedia.org/wiki/File:Marine_Debris_on_Midway_Atoll_(33603648460).jpg",
  },
  'recycling-pet': {
    source: require('../../../assets/community/recycling-pet.jpg'),
    credit: "Michal Maňas · CC BY 3.0",
    original: "https://commons.wikimedia.org/wiki/File:Bales_of_PET_bottles_3.jpg",
  },
};
export function communityPhoto(key?: string | null) {
  return key ? photos[key] : undefined;
}
