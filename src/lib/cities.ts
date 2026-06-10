/** Villes principales par code pays ISO */
export const CITIES_BY_COUNTRY: Record<string, string[]> = {
  CD: [
    'Kinshasa',
    'Lubumbashi',
    'Goma',
    'Bukavu',
    'Kisangani',
    'Mbuji-Mayi',
    'Kananga',
    'Kolwezi',
    'Matadi',
    'Mbandaka',
    'Kikwit',
    'Tshikapa',
    'Beni',
    'Butembo',
    'Uvira',
    'Kindu',
    'Boma',
    'Likasi',
    'Kalemie',
    'Bandundu',
  ],
  CG: ['Brazzaville', 'Pointe-Noire', 'Dolisie', 'Nkayi', 'Owando'],
  CM: ['Douala', 'Yaoundé', 'Garoua', 'Bafoussam', 'Bamenda', 'Maroua', 'Ngaoundéré'],
  CF: ['Bangui', 'Bimbo', 'Berbérati', 'Carnot', 'Bambari'],
  TD: ["N'Djamena", 'Moundou', 'Sarh', 'Abéché', 'Kelo'],
  GA: ['Libreville', 'Port-Gentil', 'Franceville', 'Oyem', 'Moanda'],
  GQ: ['Malabo', 'Bata', 'Ebebiyín', 'Mongomo'],
  AO: ['Luanda', 'Huambo', 'Lobito', 'Benguela', 'Lubango'],
  BI: ['Bujumbura', 'Gitega', 'Ngozi', 'Rumonge'],
  RW: ['Kigali', 'Butare', 'Gitarama', 'Ruhengeri', 'Gisenyi'],
  UG: ['Kampala', 'Gulu', 'Lira', 'Mbarara', 'Jinja'],
  TZ: ['Dar es Salaam', 'Dodoma', 'Mwanza', 'Arusha', 'Mbeya'],
  KE: ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret'],
  NG: ['Lagos', 'Abuja', 'Kano', 'Ibadan', 'Port Harcourt', 'Benin City'],
  GH: ['Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Cape Coast'],
  CI: ['Abidjan', 'Bouaké', 'Daloa', 'Yamoussoukro', 'San-Pédro'],
  SN: ['Dakar', 'Thiès', 'Saint-Louis', 'Kaolack', 'Ziguinchor'],
  ML: ['Bamako', 'Sikasso', 'Mopti', 'Ségou', 'Kayes'],
  BF: ['Ouagadougou', 'Bobo-Dioulasso', 'Koudougou', 'Banfora'],
  NE: ['Niamey', 'Zinder', 'Maradi', 'Agadez', 'Tahoua'],
  TG: ['Lomé', 'Sokodé', 'Kara', 'Atakpamé'],
  BJ: ['Cotonou', 'Porto-Novo', 'Parakou', 'Abomey'],
  GN: ['Conakry', 'Nzérékoré', 'Kankan', 'Kindia'],
  MG: ['Antananarivo', 'Toamasina', 'Antsirabe', 'Mahajanga', 'Toliara'],
  MU: ['Port-Louis', 'Beau Bassin-Rose Hill', 'Curepipe', 'Quatre Bornes'],
  ZA: ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Port Elizabeth'],
  MA: ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger', 'Agadir'],
  DZ: ['Alger', 'Oran', 'Constantine', 'Annaba', 'Blida'],
  TN: ['Tunis', 'Sfax', 'Sousse', 'Kairouan', 'Bizerte'],
  EG: ['Le Caire', 'Alexandrie', 'Gizeh', 'Louxor', 'Assouan'],
  FR: ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Bordeaux', 'Lille'],
  BE: ['Bruxelles', 'Anvers', 'Gand', 'Liège', 'Charleroi', 'Bruges'],
  CH: ['Zurich', 'Genève', 'Bâle', 'Berne', 'Lausanne'],
  CA: ['Montréal', 'Toronto', 'Vancouver', 'Ottawa', 'Calgary', 'Québec'],
  US: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami', 'Washington'],
  GB: ['Londres', 'Manchester', 'Birmingham', 'Liverpool', 'Édimbourg'],
  DE: ['Berlin', 'Munich', 'Francfort', 'Hambourg', 'Cologne'],
  ES: ['Madrid', 'Barcelone', 'Valence', 'Séville', 'Bilbao'],
  IT: ['Rome', 'Milan', 'Naples', 'Turin', 'Florence'],
  PT: ['Lisbonne', 'Porto', 'Braga', 'Coimbra', 'Faro'],
  AE: ['Dubaï', 'Abou Dabi', 'Charjah', 'Ajman'],
  CN: ['Pékin', 'Shanghai', 'Guangzhou', 'Shenzhen', 'Chengdu'],
  IN: ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad'],
}

export function getCitiesForCountry(countryCode: string): string[] {
  if (!countryCode) return []
  return CITIES_BY_COUNTRY[countryCode] ?? []
}

export function isValidCityForCountry(countryCode: string, city: string): boolean {
  if (!countryCode || !city) return false
  const cities = getCitiesForCountry(countryCode)
  return cities.includes(city)
}
