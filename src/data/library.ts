// The media library's seeded assets (Juno's contract: Atlas, Iris and Sage read it).

export type Media = {
  id: string; name: string; title: string; tags: string[]; rights: string; used: number; added: string
  /** Who added it, when it isn't read from the rights (a teammate's upload). */
  creator?: string
  /** File size in KB. Seeded photos get theirs from `sizeOf`. */
  size?: number
  /** A video (Juno's state, `s.library.videos`); a photo otherwise. */
  kind?: 'video'
  /** Length in seconds, poster (data URL or a path under public/), the Video source it feeds, the format it was converted from. */
  duration?: number; poster?: string; source?: string; from?: string
}

export const MEDIA: Media[] = [
  { id: 'md-01', name: 'mountain', title: 'Aiguilles Rouges at dusk', tags: ['Landscape', 'Trail Week'], rights: 'Fernway', used: 4, added: '12 Nov' },
  { id: 'md-02', name: 'lake', title: 'Lac Blanc, sunrise', tags: ['Landscape', 'UGC'], rights: 'UGC · @julien_trail, permission granted', used: 2, added: '20 Nov' },
  { id: 'md-03', name: 'pack', title: 'Ridge 28L · Moss, studio', tags: ['Product', 'Ridge'], rights: 'Fernway', used: 9, added: '3 Sep' },
  { id: 'md-04', name: 'bottle', title: 'Summit Bottle · Slate, studio', tags: ['Product', 'Bottle'], rights: 'Fernway', used: 7, added: '3 Sep' },
  { id: 'md-05', name: 'jacket', title: 'Storm Jacket · Ember, studio', tags: ['Product', 'Storm'], rights: 'Fernway', used: 6, added: '10 Oct' },
  { id: 'md-06', name: 'fleece', title: 'Ember Fleece · Ember, studio', tags: ['Product', 'Fleece'], rights: 'Fernway', used: 3, added: '10 Oct' },
  { id: 'md-07', name: 'workshop', title: 'Annecy repair workshop', tags: ['Repair', 'Behind the scenes'], rights: 'Fernway', used: 3, added: '14 Oct' },
  { id: 'md-08', name: 'sunrise', title: 'Col de la Forclaz, 6am', tags: ['Landscape'], rights: 'Fernway', used: 2, added: '2 Nov' },
  { id: 'md-09', name: 'trail', title: 'GR5 forest section', tags: ['Landscape', 'Trail'], rights: 'Fernway', used: 1, added: '18 Oct' },
  { id: 'md-10', name: 'tent', title: 'Bivouac above Chamonix', tags: ['Camp'], rights: 'Creator · @camille.outdoors, licensed until Dec 2025', used: 1, added: '6 Nov' },
  { id: 'md-11', name: 'camp', title: 'Camp at golden hour', tags: ['Camp', 'Landscape'], rights: 'Fernway', used: 0, added: '21 Nov' },
  { id: 'md-12', name: 'ridge', title: 'GR20 ridge line', tags: ['Landscape', 'UGC'], rights: 'UGC · @lea.hikes, permission granted', used: 1, added: '15 Nov' },
  { id: 'md-13', name: 'snow', title: 'First snow on the Semnoz', tags: ['Landscape', 'Winter'], rights: 'Fernway', used: 1, added: '19 Nov' },
  { id: 'md-14', name: 'river', title: 'Gorges du Fier', tags: ['Landscape'], rights: 'Fernway', used: 0, added: '8 Nov' },
  { id: 'md-15', name: 'forest', title: 'Bauges forest trail', tags: ['Landscape', 'Trail'], rights: 'Fernway', used: 2, added: '30 Sep' },
  { id: 'md-16', name: 'rain', title: 'Rain test, GR5', tags: ['Product', 'Storm'], rights: 'Fernway', used: 3, added: '12 Oct' },
  { id: 'md-17', name: 'valley', title: 'Vallée de Chamonix', tags: ['Landscape'], rights: 'Fernway', used: 1, added: '1 Oct' },
  { id: 'md-18', name: 'boots', title: 'Boots drying by the hut', tags: ['Lifestyle'], rights: 'Fernway', used: 0, added: '22 Oct' },
  { id: 'md-19', name: 'stove', title: 'Morning stove, studio', tags: ['Product', 'Lifestyle'], rights: 'Fernway', used: 1, added: '25 Sep' },
  { id: 'md-20', name: 'map', title: 'Route planning, IGN map', tags: ['Lifestyle'], rights: 'Fernway', used: 2, added: '17 Sep' },
  { id: 'md-21', name: 'mug', title: 'Coffee at 2,000 m', tags: ['Lifestyle'], rights: 'Fernway', used: 1, added: '20 Nov' },
  { id: 'md-22', name: 'team', title: 'Team meeting, Annecy office', tags: ['Behind the scenes'], rights: 'Fernway', used: 2, added: '4 Nov' },
  { id: 'md-23', name: 'night', title: 'Stars over the Aravis', tags: ['Landscape'], rights: 'Creator · @theo.wild, licensed until Jan 2026', used: 0, added: '9 Nov' },
  { id: 'md-24', name: 'coast', title: 'Coastal path, Brittany', tags: ['Landscape'], rights: 'Fernway', used: 0, added: '28 Aug' },
  { id: 'md-25', name: 'desert', title: 'Wadi Rum trek', tags: ['Landscape', 'UGC'], rights: 'UGC · @ana.climbs, permission granted', used: 1, added: '2 Oct' },
  { id: 'md-26', name: 'city', title: 'Storm Jacket in Lyon', tags: ['Lifestyle', 'Storm'], rights: 'Fernway', used: 1, added: '14 Nov' },
  { id: 'md-27', name: 'snow', title: 'Snowshoe tracks', tags: ['Winter'], rights: 'Fernway', used: 0, added: '22 Nov' },
  { id: 'md-28', name: 'mountain', title: 'Mont Blanc from Brévent', tags: ['Landscape'], rights: 'Fernway', used: 3, added: '11 Sep' },
  { id: 'md-29', name: 'pack', title: 'Ridge 28L · Glacier, on trail', tags: ['Product', 'Ridge', 'UGC'], rights: 'UGC · @camille.outdoors, permission granted', used: 2, added: '19 Nov' },
  { id: 'md-30', name: 'workshop', title: 'Zip repair, close-up (October)', tags: ['Repair'], rights: 'Fernway', used: 0, added: '16 Oct' },
]

/** What Juno wrote for each asset: a line of context (who, where, which product) and the alt text. */
export const DESCRIPTIONS: Record<string, { note: string; alt: string }> = {
  'md-01': { note: 'Aiguilles Rouges from the Brévent path, the evening before Trail Week.', alt: 'Jagged mountain ridge in blue dusk light above a dark valley.' },
  'md-02': { note: 'Julien’s sunrise at Lac Blanc, shared under #fernway. Permission in DMs.', alt: 'Still alpine lake at sunrise reflecting snowy peaks.' },
  'md-03': { note: 'Ridge 28L in Moss, studio packshot from the autumn shoot.', alt: 'Green Ridge 28L backpack standing on a white background.' },
  'md-04': { note: 'Summit Bottle in Slate, studio packshot.', alt: 'Slate-grey steel water bottle with a loop cap on a white background.' },
  'md-05': { note: 'Storm Jacket in Ember, studio, hood up.', alt: 'Orange-red rain jacket with the hood up on a white background.' },
  'md-06': { note: 'Ember Fleece, studio, front view.', alt: 'Orange zip fleece laid flat on a white background.' },
  'md-07': { note: 'Léa at the Annecy repair workshop, sewing machine bench.', alt: 'Workbench with a sewing machine, thread spools and a backpack being repaired.' },
  'md-08': { note: 'Col de la Forclaz at 6am, from the October team hike.', alt: 'First light over a mountain pass with mist in the valley.' },
  'md-09': { note: 'GR5 forest section above Samoëns.', alt: 'Narrow trail through a pine forest with sunlight between the trunks.' },
  'md-10': { note: 'Camille’s bivouac above Chamonix. Licensed until December.', alt: 'Small tent on a grassy ledge facing snowy peaks at dusk.' },
  'md-11': { note: 'Camp at golden hour on the Trail Week recce.', alt: 'Tent glowing in low golden light on a high meadow.' },
  'md-12': { note: 'Léa H.’s GR20 ridge line, shared under #fernway. Permission granted.', alt: 'Rocky ridge path on Corsica’s GR20 under a clear sky.' },
  'md-13': { note: 'First snow on the Semnoz, seen from the office.', alt: 'Light snow on a forested mountain under grey cloud.' },
  'md-14': { note: 'Gorges du Fier, summer team outing.', alt: 'Turquoise river between steep limestone walls.' },
  'md-15': { note: 'Bauges forest trail in early autumn.', alt: 'Wide forest path covered in yellow leaves.' },
  'md-16': { note: 'Storm Jacket rain test on the GR5, October.', alt: 'Hiker in an orange rain jacket walking through heavy rain.' },
  'md-17': { note: 'Vallée de Chamonix from the Planpraz lift.', alt: 'Green valley with a town below glaciated peaks.' },
  'md-18': { note: 'Boots drying outside the Refuge de Bostan.', alt: 'Two pairs of hiking boots drying on a wooden hut bench.' },
  'md-19': { note: 'Morning stove setup, studio still life.', alt: 'Camping stove boiling water next to a metal mug.' },
  'md-20': { note: 'Route planning for Trail Week on the IGN 3530 map.', alt: 'Hands tracing a route on a topographic map with a compass.' },
  'md-21': { note: 'Coffee at 2,000 m on the Trail Week recce.', alt: 'Steaming enamel mug held up against mountain scenery.' },
  'md-22': { note: 'Monday team meeting at the Annecy office.', alt: 'Five people around a table with laptops and product samples.' },
  'md-23': { note: 'Théo’s night sky over the Aravis. Licensed until January.', alt: 'Milky Way above a dark mountain silhouette.' },
  'md-24': { note: 'Coastal path in Brittany, GR34, from a customer trip.', alt: 'Cliff-top path above a rocky Atlantic coast.' },
  'md-25': { note: 'Ana’s Wadi Rum trek with a Ridge 28L. Permission granted.', alt: 'Hiker with a backpack walking across red desert sand between rock walls.' },
  'md-26': { note: 'Storm Jacket in Lyon, city lookbook.', alt: 'Person in an orange rain jacket crossing a wet city street.' },
  'md-27': { note: 'Snowshoe tracks on the Semnoz plateau.', alt: 'Snowshoe tracks leading across fresh snow toward pine trees.' },
  'md-28': { note: 'Mont Blanc from the Brévent summit.', alt: 'Snow-covered Mont Blanc massif under a blue sky.' },
  'md-29': { note: 'Camille on the trail with the Ridge 28L in Glacier. Permission granted.', alt: 'Hiker seen from behind wearing a light-blue backpack on a mountain path.' },
  'md-30': { note: 'Zip repair close-up from the October workshop session.', alt: 'Close-up of hands replacing a zip slider on a backpack pocket.' },
  'md-v1': { note: 'Raw rain test of the Storm Jacket on the GR20, filmed by Claire for the Trail Week clips.', alt: 'Video: a hiker in an orange rain jacket walking a ridge in heavy rain.' },
  // Claire's Trail Week shoot (SHOOT): what Juno writes when the photos arrive.
  'md-31': { note: 'Trail Week day 1: the group on the Aiguillette ridge, Ridge 28L on every back.', alt: 'Line of hikers with backpacks walking a grassy ridge above a valley.' },
  'md-32': { note: 'Trail Week night 1: camp below the Col de Balme.', alt: 'Three tents on a meadow at dusk with peaks behind.' },
  'md-33': { note: 'Trail Week: boots lined up outside the Refuge du Col de Balme.', alt: 'Row of muddy hiking boots on a hut terrace.' },
  'md-34': { note: 'Trail Week morning coffee, Summit Bottle in shot.', alt: 'Enamel mug and a slate water bottle on a rock at sunrise.' },
}

/** A Library folder. One level: Juno files by product, topic or campaign; Sam renames, adds, moves. */
export type Folder = { id: string; name: string }
export const FOLDERS: Folder[] = [
  { id: 'f-trailweek', name: 'Trail Week' }, { id: 'f-products', name: 'Products' }, { id: 'f-repair', name: 'Repair' },
  { id: 'f-community', name: 'Community' }, { id: 'f-landscapes', name: 'Landscapes' }, { id: 'f-life', name: 'Lifestyle and team' },
]

/** Claire's raw GR20 rain test (script event `ev-library-video`): a 1.4 GB MOV Juno converts, compresses and cuts. */
export const RAW_VIDEO: Media = {
  id: 'md-v1', name: 'video:md-v1', title: 'GR20 rain test', tags: ['Storm'], rights: 'Fernway', used: 0, added: '30 Nov', creator: 'Claire Dubois',
  size: 1_468_006, kind: 'video', poster: 'media/gr20/poster.jpg', source: 'gr20', from: 'MOV',
}

/** Claire's Trail Week shoot (script event `ev-library-shoot`): 4 photos Juno hasn't described yet. */
export const SHOOT: Media[] = [
  { id: 'md-31', name: 'ridge', title: 'IMG_4102', tags: [], rights: 'Fernway', used: 0, added: '30 Nov', creator: 'Claire Dubois', size: 3820 },
  { id: 'md-32', name: 'camp', title: 'IMG_4117', tags: [], rights: 'Fernway', used: 0, added: '30 Nov', creator: 'Claire Dubois', size: 4105 },
  { id: 'md-33', name: 'boots', title: 'IMG_4123', tags: [], rights: 'Fernway', used: 0, added: '30 Nov', creator: 'Claire Dubois', size: 2960 },
  { id: 'md-34', name: 'mug', title: 'IMG_4140', tags: [], rights: 'Fernway', used: 0, added: '30 Nov', creator: 'Claire Dubois', size: 3310 },
]
