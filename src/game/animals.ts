import type { AnimalSpec, Language } from './types';

export const ANIMALS: readonly AnimalSpec[] = [
  {
    id: 'bird',
    nameENG: 'Bird',
    nameENG4Ret: 'the bird',
    nameGER: 'Vogel',
    nameGER4Ret: 'der Vogel',
    soundUrl: './audio/animals/bird.mp3',
  },
  {
    id: 'camel',
    nameENG: 'Camel',
    nameENG4Ret: 'the camel',
    nameGER: 'Kamel',
    nameGER4Ret: 'das Kamel',
    soundUrl: './audio/animals/camel.mp3',
  },
  {
    id: 'cat',
    nameENG: 'Cat',
    nameENG4Ret: 'the cat',
    nameGER: 'Katze',
    nameGER4Ret: 'die Katze',
    soundUrl: './audio/animals/cat.mp3',
  },
  {
    id: 'chicken',
    nameENG: 'Chicken',
    nameENG4Ret: 'the chicken',
    nameGER: 'Küken',
    nameGER4Ret: 'das Küken',
    soundUrl: './audio/animals/chicken.mp3',
  },
  {
    id: 'dog',
    nameENG: 'Dog',
    nameENG4Ret: 'the dog',
    nameGER: 'Hund',
    nameGER4Ret: 'der Hund',
    soundUrl: './audio/animals/dog.mp3',
  },
  {
    id: 'elephant',
    nameENG: 'Elephant',
    nameENG4Ret: 'the elephant',
    nameGER: 'Elefant',
    nameGER4Ret: 'der Elefant',
    soundUrl: './audio/animals/elephant.mp3',
  },
  {
    id: 'horse',
    nameENG: 'Horse',
    nameENG4Ret: 'the horse',
    nameGER: 'Pferd',
    nameGER4Ret: 'das Pferd',
    soundUrl: './audio/animals/horse.mp3',
  },
  {
    id: 'leopard',
    nameENG: 'Leopard',
    nameENG4Ret: 'the leopard',
    nameGER: 'Leopard',
    nameGER4Ret: 'der Leopard',
    soundUrl: './audio/animals/leopard.mp3',
  },
  {
    id: 'penguin',
    nameENG: 'Penguin',
    nameENG4Ret: 'the penguin',
    nameGER: 'Pinguin',
    nameGER4Ret: 'der Pinguin',
    soundUrl: './audio/animals/penguin.mp3',
  },
  {
    id: 'pig',
    nameENG: 'Pig',
    nameENG4Ret: 'the pig',
    nameGER: 'Schwein',
    nameGER4Ret: 'das Schwein',
    soundUrl: './audio/animals/pig.mp3',
  },
  {
    id: 'pug',
    nameENG: 'Pug',
    nameENG4Ret: 'the pug',
    nameGER: 'Mops',
    nameGER4Ret: 'der Mops',
    soundUrl: './audio/animals/pug.mp3',
  },
  {
    id: 'rhino',
    nameENG: 'Rhino',
    nameENG4Ret: 'the rhino',
    nameGER: 'Nashorn',
    nameGER4Ret: 'das Nashorn',
    soundUrl: './audio/animals/rhino.mp3',
  },
  {
    id: 'sheep',
    nameENG: 'Sheep',
    nameENG4Ret: 'the sheep',
    nameGER: 'Schaf',
    nameGER4Ret: 'das Schaf',
    soundUrl: './audio/animals/sheep.mp3',
  },
  {
    id: 'tiger',
    nameENG: 'Tiger',
    nameENG4Ret: 'the tiger',
    nameGER: 'Tiger',
    nameGER4Ret: 'der Tiger',
    soundUrl: './audio/animals/tiger.mp3',
  },
];

const animalById = new Map<string, AnimalSpec>(ANIMALS.map((a) => [a.id, a]));

export function getAnimalSpec(id: string): AnimalSpec {
  const spec = animalById.get(id);
  if (!spec) {
    throw new Error(`Unknown animal id: ${id}`);
  }
  return spec;
}

export function getAnimalDisplayName(id: string, lang: Language): string {
  const spec = getAnimalSpec(id);
  return lang === 'GER' ? spec.nameGER : spec.nameENG;
}

export function getAnimalRetrievalName(id: string, lang: Language): string {
  const spec = getAnimalSpec(id);
  return lang === 'GER' ? spec.nameGER4Ret : spec.nameENG4Ret;
}
