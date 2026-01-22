export type Service = {
  id: string;
  name: string;
  duration: number;
};

export const SERVICES: Service[] = [
  { id: 'nowa-aplikacja-rzes', name: 'Nowa aplikacja rzęs', duration: 150 },
  { id: 'uzupelnienie-rzes', name: 'Uzupełnienie rzęs', duration: 120 },
  { id: 'sciaganie-rzes', name: 'Ściąganie rzęs', duration: 30 },
  { id: 'mezoterapia-iglowa-twarz', name: 'Mezoterapia igłowa twarz', duration: 75 },
  { id: 'mezoterapia-iglowa-szyja', name: 'Mezoterapia igłowa szyja', duration: 45 },
  { id: 'mezoterapia-iglowa-dekolt', name: 'Mezoterapia igłowa dekolt', duration: 45 },
  { id: 'mezoterapia-twarz-szyja', name: 'Mezoterapia twarz + szyja', duration: 90 },
  { id: 'mezoterapia-iglowa-szyja-dekolt', name: 'Mezoterapia igłowa szyja + dekolt', duration: 75 },
  { id: 'mezoterapia-iglowa-twarz-szyja-dekolt', name: 'Mezoterapia igłowa twarz + szyja + dekolt', duration: 105 },
  { id: 'mezoterapia-iglowa-dloni', name: 'Mezoterapia igłowa dłoni', duration: 60 },
  { id: 'mezoterapia-iglowa-okolica-oczu', name: 'Mezoterapia igłowa okolica oczu', duration: 45 },
  { id: 'mezoterapia-iglowa-skory-glowy', name: 'Mezoterapia igłowa skóry głowy', duration: 90 },
  { id: 'btx-1-okolica', name: 'Btx 1 okolica', duration: 25 },
  { id: 'btx-2-okolice', name: 'Btx 2 okolice', duration: 35 },
  { id: 'btx-3-okolice', name: 'Btx 3 okolice', duration: 45 },
  { id: 'baby-btx', name: 'Baby btx', duration: 60 },
  { id: 'modelowanie-ust', name: 'Modelowanie ust', duration: 75 },
  { id: 'modelowanie-brody', name: 'Modelowanie brody', duration: 30 },
  { id: 'modelowanie-policzkow', name: 'Modelowanie policzków', duration: 75 },
  { id: 'stymulatory-tkankowe-twarz', name: 'Stymulatory tkankowe twarz', duration: 60 },
  { id: 'stymulatory-tkankowe-okolica-oczu', name: 'Stymulatory tkankowe okolica oczu', duration: 45 },
  { id: 'koktajl-monako', name: 'Koktajl Monako', duration: 90 },
  { id: 'arabski-lifting', name: 'Arabski lifting', duration: 90 },
  { id: 'kwasy-peeling-chemiczny', name: 'Kwasy - Peeling chemiczny', duration: 60 },
  { id: 'nici-pdo-plla-full-face', name: 'Nici PDO i PLLA Full face', duration: 120 },
  { id: 'nici-pdo-plla', name: 'Nici PDO i PLLA', duration: 60 },
  { id: 'lipoliza-iniekcyjna-podbrodek', name: 'Lipoliza iniekcyjna podbródek', duration: 30 },
  { id: 'lipoliza-iniekcyjna-okolica', name: 'Lipoliza iniekcyjna okolica', duration: 60 }
];

export const SERVICE_IDS = SERVICES.map((service) => service.id);

export const getServiceByValue = (value?: string | null) => {
  if (!value) return null;
  return SERVICES.find((service) => service.id === value || service.name === value) ?? null;
};

export const getServiceName = (value?: string | null) => {
  const service = getServiceByValue(value);
  return service ? service.name : value ?? '';
};
