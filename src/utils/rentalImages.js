/**
 * Maps Om Bichayat Kendra rental items (129 items across 8 categories)
 * to authentic Maharashtrian wedding & catering photography hosted under /images/.
 */

const CATEGORY_FALLBACK = {
  'Bichayat & Pangat Seating': '/images/rentals/satranji-gadi-lod.jpg',
  'Cooking Utensils': '/images/rentals/patila-bhagona-halwai.jpg',
  'Counter & Misc': '/images/banquet-round-table-red.jpg',
  'Dining & Tableware': '/images/rentals/maharaja-brass-thali.jpg',
  'Lighting & Utility': '/images/event-hall-led-stage.jpg',
  'Prep & Storage': '/images/rentals/patila-bhagona-halwai.jpg',
  'Serving & Buffet': '/images/rentals/copper-chafing-dish.jpg',
  'Traditional Brass & Puja': '/images/rentals/brass-samai-puja.jpg',
};

const KEYWORD_RULES = [
  // Traditional Brass & Puja (checked first so ceremonial carved pat/chourang matches before pangat paat)
  { keys: ['घंगाळ', 'ghangal', 'उरळी', 'urli', 'अक्षता परात', 'akshata parat'], img: '/images/rentals/brass-ghangal-urli.jpg' },
  { keys: ['चौरंग', 'chourang', 'हवन कुंड', 'havan kund', 'नक्षीदार लाकडी पाट'], img: '/images/rentals/carved-wooden-chourang-havan.jpg' },
  { keys: ['समई', 'samai', 'निरांजन', 'niranjan', 'पूजा ताट', 'पंचारती', 'puja thali', 'पळी-पंचपात्री', 'pali-panchapatri', 'कलश', 'kalash', 'गुलाबदाणी', 'अत्तरदाणी', 'gulabdani'], img: '/images/rentals/brass-samai-puja.jpg' },

  // Bichayat & Pangat Seating
  { keys: ['लाकडी पाट', 'pangat sitting paat', 'pangat'], img: '/images/rentals/wooden-pangat-paat.jpg' },
  { keys: ['सतरंजी', 'जाजम', 'satranji', 'लोड', 'तक्के', 'lod', 'bolster', 'गादी', 'चादर', 'gadi', 'chadar'], img: '/images/rentals/satranji-gadi-lod.jpg' },
  { keys: ['राऊंड टेबल', 'round table'], img: '/images/banquet-round-table-red.jpg' },
  { keys: ['पांढरा लाउंज', 'white leather lounge'], img: '/images/white-lounge-sofa-set.jpg' },
  { keys: ['लाल सोफा', 'red velvet steel frame'], img: '/images/red-steel-sofa-set.jpg' },
  { keys: ['शाही खुर्च्या', 'banquet chairs'], img: '/images/white-banquet-chairs.jpg' },
  { keys: ['मॅट कार्पेट', 'red carpet', 'green lawn mat'], img: '/images/maharashtrian-wedding-mandap.jpg' },

  // Cooking Utensils
  { keys: ['तंदूर', 'tandoor', 'सिगडी', 'sigri', 'डोसा', 'उत्तप्पा', 'dosa tawa', 'tawa', 'chapati', 'खापर', 'mande khapar', 'कोळसा चिमटा', 'fire tongs'], img: '/images/rentals/tandoor-dosa-tawa.jpg' },
  { keys: ['कढई', 'kadai', 'भट्टी', 'bhatti', 'burner', 'फ्रायर', 'fryer', 'झारा', 'jhara', 'palta', 'उलथणे', 'खुरपी', 'khurpi', 'chamcha', 'ladle', 'जिलबी', 'jalebi', 'गॅस पाईप', 'gas kit'], img: '/images/rentals/halwai-kadai-bhatti.jpg' },
  { keys: ['हंडी', 'deg', 'handi', 'तांबे-पितळ कलई'], img: '/images/royal-handi-hero.png' },
  { keys: ['मोदक', 'modak', 'पुरण', 'puran', 'खलबत्ता', 'mortar', 'masala box', 'dabba', 'steamer', 'idli cooker'], img: '/images/rentals/maharashtrian-puran-modak.jpg' },
  { keys: ['patila', 'bhagona', 'पातेले', 'top', 'pressure cooker', 'तेल ओतण्याचा', 'oil drum'], img: '/images/rentals/patila-bhagona-halwai.jpg' },

  // Serving & Buffet
  { keys: ['dispenser', 'flask', 'kettle', 'water drum', 'मठ्ठा', 'ताक', 'buttermilk', 'lassi', 'मिठाई', 'फरसाण', 'display stand', 'ice cream', 'आइस्क्रीम', 'juice', 'tea / coffee'], img: '/images/rentals/buffet-dispensers-sweets.jpg' },
  { keys: ['chafing', 'चेफिंग', 'हंडी वॉर्मर', 'handi warmer', 'serving tray', 'biryani serving', 'display platter', 'chaat counter', 'चाट काउंटर', 'donga', 'serving bowl', 'चटणी', 'chutney', 'आमरस', 'खीर', 'वाढणी', 'padi', 'rice paddle', 'tongs', 'chimta', 'serving spoon'], img: '/images/rentals/copper-chafing-dish.jpg' },

  // Dining & Tableware
  { keys: ['महाराजा थाळी', 'maharaja thali', 'पितळी', 'तांब्याचा', 'तांब्या-पितळी', 'copper water jug', 'brass water glass', 'चांदी-पॉलिश', 'silver-finish', 'pangat taat'], img: '/images/rentals/maharaja-brass-thali.jpg' },
  { keys: ['dinner plate', 'quarter', 'katori', 'water glass', 'spoon', 'fork', 'soup bowl', 'tea / coffee cup', 'thali', 'melamine', 'आइस्क्रीम व श्रीखंड वाटी', 'काचेचा', 'नाश्ता', 'नॅपकिन', 'serving tray with handles', 'steel water jug', 'स्टील पाण्याचा जग'], img: '/images/rentals/maharaja-brass-thali.jpg' },

  // Prep & Storage
  { keys: ['परात', 'parat', 'belan', 'chakla', 'चाळणी', 'chhalni', 'sieve', 'विळी', 'vili', 'किसणी', 'cutting board', 'mix', 'grinder', 'kneading', 'कणीक'], img: '/images/rentals/maharashtrian-puran-modak.jpg' },
  { keys: ['hot case', 'हॉट बॉक्स', 'ice box', 'milk can', 'दुधाचा', 'bucket', 'mug', 'drum', 'crate', 'पेटी', 'trunk', 'dustbin', 'food cover', 'धान्य', 'rice wash'], img: '/images/rentals/patila-bhagona-halwai.jpg' },

  // Counter & Misc
  { keys: ['buffet counter', 'banquet table', 'table cloth', 'टेबल क्लॉथ', 'frill'], img: '/images/lawn-yellow-round-tables.jpg' },
  { keys: ['gas cylinder', 'hand wash', 'dustbin', 'डस्टबिन'], img: '/images/rentals/halwai-kadai-bhatti.jpg' },

  // Lighting & Utility
  { keys: ['एलईडी', 'focus', 'सिरीयल', 'light', 'sound', 'साउंड', 'माइक', 'generator', 'जनरेटर'], img: '/images/event-hall-led-stage.jpg' },
  { keys: ['cooler', 'कूलर', 'fan', 'फॅन'], img: '/images/chandelier-hall-seating.jpg' },
  { keys: ['water jar', 'थर्मस जार', '20l water'], img: '/images/rentals/buffet-dispensers-sweets.jpg' },
];

export function getRentalImage(item) {
  if (item?.image && typeof item.image === 'string' && item.image.trim()) {
    return item.image.trim();
  }
  const lower = String(item?.name || '').toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.keys.some((k) => lower.includes(k.toLowerCase()))) {
      return rule.img;
    }
  }
  return CATEGORY_FALLBACK[item?.category] || '/images/rentals/maharaja-brass-thali.jpg';
}

export function getFallbackRentalImage(category) {
  return CATEGORY_FALLBACK[category] || '/images/rentals/maharaja-brass-thali.jpg';
}
