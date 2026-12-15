export type DemoCar = {
  photo: string;
  make: string;
  model: string;
  year: number;
  color: 'rod' | 'bla' | 'gron' | 'gul' | 'orange' | 'vit' | 'svart' | 'silver' | 'lila' | 'rosa';
  nickname: string;
};

export const CARS: DemoCar[] = [
  { photo: 'car-01.jpg', make: 'Volvo', model: '740 GL', year: 1989, color: 'silver', nickname: 'Silverpilen' },
  { photo: 'car-02.jpg', make: 'Volvo', model: '245', year: 1987, color: 'bla', nickname: 'Blåbärssoppan' },
  { photo: 'car-03.jpg', make: 'BMW', model: '318i', year: 1991, color: 'rod', nickname: 'Rostiga Rut' },
  { photo: 'car-04.jpg', make: 'Saab', model: '900', year: 1987, color: 'svart', nickname: 'Svarta Svanen' },
  { photo: 'car-05.jpg', make: 'Mercedes-Benz', model: '230E', year: 1984, color: 'silver', nickname: 'Turbo-Tanten' },
  { photo: 'car-06.jpg', make: 'Volvo', model: '240', year: 1988, color: 'vit', nickname: 'Gräddbullen' },
  { photo: 'car-07.jpg', make: 'Volvo', model: '242', year: 1982, color: 'gul', nickname: 'Smörklicken' },
  { photo: 'car-08.jpg', make: 'Volvo', model: 'S60', year: 2004, color: 'svart', nickname: 'Nattsvärmaren' },
  { photo: 'car-09.jpg', make: 'Mercedes-Benz', model: '240D', year: 1982, color: 'vit', nickname: 'Taxi-Tore' },
  { photo: 'car-10.jpg', make: 'Mercedes-Benz', model: '200', year: 1980, color: 'gul', nickname: 'Kanelbullen' },
  { photo: 'car-11.jpg', make: 'Saab', model: '9-3', year: 2003, color: 'silver', nickname: 'Stålfarfar' },
  { photo: 'car-12.jpg', make: 'Volvo', model: '244', year: 1985, color: 'vit', nickname: 'Snöbollen' },
  { photo: 'car-13.jpg', make: 'Citroën', model: '2CV', year: 1979, color: 'gul', nickname: 'Fulankan' },
  { photo: 'car-14.jpg', make: 'Fiat', model: '128', year: 1976, color: 'gron', nickname: 'Grodan' },
  { photo: 'car-15.jpg', make: 'Fiat', model: '127', year: 1981, color: 'vit', nickname: 'Sockerbiten' },
  { photo: 'car-16.jpg', make: 'Saab', model: '900', year: 1986, color: 'svart', nickname: 'Dammråttan' },
  { photo: 'car-17.jpg', make: 'Volkswagen', model: 'Bubbla', year: 1972, color: 'bla', nickname: 'Blåmesen' },
  { photo: 'car-18.jpg', make: 'Lada', model: '2104', year: 1988, color: 'rod', nickname: 'Rödbetan' },
  { photo: 'car-19.jpg', make: 'Volkswagen', model: 'Bubbla', year: 1974, color: 'orange', nickname: 'Apelsinen' },
  { photo: 'car-20.jpg', make: 'Volkswagen', model: 'Bubbla', year: 1970, color: 'gron', nickname: 'Mintkolan' },
];
