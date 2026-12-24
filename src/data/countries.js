// One entry per round. The outline clue and the answer area come from the
// bundled atlas (world-atlas, matched on `atlasId`), so only the photo is remote.

import jpFlag from 'flag-icons/flags/4x3/jp.svg'
import brFlag from 'flag-icons/flags/4x3/br.svg'
import egFlag from 'flag-icons/flags/4x3/eg.svg'
import noFlag from 'flag-icons/flags/4x3/no.svg'
import inFlag from 'flag-icons/flags/4x3/in.svg'
import auFlag from 'flag-icons/flags/4x3/au.svg'
import mxFlag from 'flag-icons/flags/4x3/mx.svg'
import isFlag from 'flag-icons/flags/4x3/is.svg'
import peFlag from 'flag-icons/flags/4x3/pe.svg'
import maFlag from 'flag-icons/flags/4x3/ma.svg'

const unsplash = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1080&h=1920&q=75`

export const COUNTRIES = [
  {
    id: 'japan',
    atlasId: '392',
    name: 'Japan',
    capital: 'Tokyo',
    region: 'Eastern Asia',
    flag: jpFlag,
    photo: { src: unsplash('photo-1480796927426-f609979314bd'), by: 'Alain Bonnardeaux' },
    fact: 'Slurping your noodles is polite here, and trains apologise for being a minute late.',
  },
  {
    id: 'brazil',
    atlasId: '076',
    name: 'Brazil',
    capital: 'Brasília',
    region: 'South America',
    flag: brFlag,
    photo: { src: unsplash('photo-1483729558449-99ef09a8c325'), by: 'Agustín Diaz' },
    fact: 'Most of the Amazon rainforest is here, and nearly all the neighbours speak a different language.',
  },
  {
    id: 'egypt',
    atlasId: '818',
    name: 'Egypt',
    capital: 'Cairo',
    region: 'Northern Africa',
    flag: egFlag,
    photo: { src: unsplash('photo-1539768942893-daf53e448371'), by: 'Spencer Davis' },
    fact: 'Nearly everyone lives along one river. The rest is sand, and one very old wonder.',
  },
  {
    id: 'norway',
    atlasId: '578',
    name: 'Norway',
    capital: 'Oslo',
    region: 'Northern Europe',
    flag: noFlag,
    photo: { src: unsplash('photo-1531366936337-7c912a4589a7'), by: 'Sebastian Müller' },
    fact: 'Its coast is so crinkled by fjords that, pulled straight, it would wrap around the world.',
  },
  {
    id: 'india',
    atlasId: '356',
    name: 'India',
    capital: 'New Delhi',
    region: 'Southern Asia',
    flag: inFlag,
    photo: { src: unsplash('photo-1524492412937-b28074a5d7da'), by: 'Hardik Sharma' },
    fact: 'Chess began here, and more people vote in its elections than anywhere else.',
  },
  {
    id: 'australia',
    atlasId: '036',
    name: 'Australia',
    capital: 'Canberra',
    region: 'Oceania',
    flag: auFlag,
    photo: { src: unsplash('photo-1506905925346-21bda4d32df4'), by: 'Photoholgic' },
    fact: 'One country, one whole continent, and about twice as many kangaroos as people.',
  },
  {
    id: 'mexico',
    atlasId: '484',
    name: 'Mexico',
    capital: 'Mexico City',
    region: 'North America',
    flag: mxFlag,
    photo: { src: unsplash('photo-1518638150340-f706e86654de'), by: 'Jorge Aguilar' },
    fact: 'The Aztecs drank chocolate here, in a capital built on a lake.',
  },
  {
    id: 'iceland',
    atlasId: '352',
    name: 'Iceland',
    capital: 'Reykjavík',
    region: 'Northern Europe',
    flag: isFlag,
    photo: { src: unsplash('photo-1474690870753-1b92efa1f2d8'), by: 'Jon Flobrant' },
    fact: 'Volcanoes heat the homes, there is no army, and the phone book is sorted by first name.',
  },
  {
    id: 'peru',
    atlasId: '604',
    name: 'Peru',
    capital: 'Lima',
    region: 'South America',
    flag: peFlag,
    photo: { src: unsplash('photo-1526392060635-9d6019884377'), by: 'Willian Justen de Vasconcellos' },
    fact: 'Thousands of kinds of potato grow here, below an Inca city the clouds hide most mornings.',
  },
  {
    id: 'morocco',
    atlasId: '504',
    name: 'Morocco',
    capital: 'Rabat',
    region: 'Northern Africa',
    flag: maFlag,
    photo: { src: unsplash('photo-1489493585363-d69421e0edd3'), by: 'Dario Veronesi' },
    fact: 'You can ski in the Atlas and sleep in the Sahara on the same trip.',
  },
]
