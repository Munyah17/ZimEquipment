// Temporary seed records for the Agricultural equipment category.
// These merge into product queries until the matching migration
// (supabase/migrations/202612170006_seed_agri_machines.sql) is run —
// real DB rows always win on slug.
export const seedProducts=[{
 id:'aeed0001-0000-4000-8000-000000000001',
 category_id:'f05ecb8a-5a2e-4881-a9b2-8477be7042ab',
 categories:{name:'Agricultural equipment'},
 name:'ZEG-H800 Grain Hammer Mill',
 slug:'zeg-h800-grain-hammer-mill',
 short_description:'Hammer mill for maize, sorghum and stockfeed milling.',
 description:'High-throughput hammer mill for village-level and small-scale commercial grain milling. Interchangeable screens control final particle size for mealie meal or stockfeed.',
 image_url:null,
 capacity_text:'Up to 800 kg per hour',
 power_requirements:'11 kW electric motor',
 phase:'Three-phase',
 voltage:'380–415 V',
 dimensions:'1.4 × 0.9 × 1.6 m',
 weight:'~320 kg',
 space_requirements:'Approx. 3 × 3 m working area with bagging space',
 installation_requirements:'Bolts to a level concrete plinth; dedicated 32 A three-phase supply; dry, ventilated housing',
 operator_requirements:'One operator for feeding and bagging',
 raw_material_requirements:'Dry maize, sorghum, soybean or stockfeed grain',
 maintenance_information:'Inspect and rotate hammers weekly; grease bearings monthly; replace screens when worn',
 price_status:'quote_required',
 landed_price:null,
 availability_status:'imported_on_order',
 published:true,
 industry:'Agricultural processing',
 product_industries:[{industry:'Agricultural processing'}],
},{
 id:'aeed0002-0000-4000-8000-000000000002',
 category_id:'f05ecb8a-5a2e-4881-a9b2-8477be7042ab',
 categories:{name:'Agricultural equipment'},
 name:'ZEG-WT12 Walking Tractor & Implement Set',
 slug:'zeg-wt12-walking-tractor',
 short_description:'Two-wheel diesel tractor with plough, rotavator and trailer.',
 description:'Versatile two-wheel tractor for smallholder land preparation, ridging and haulage. Supplied with single-furrow plough, rotavator and 1-tonne trailer.',
 image_url:null,
 capacity_text:'Approx. 1 ha per day depending on implement',
 power_requirements:'12 HP water-cooled diesel engine',
 phase:null,
 voltage:null,
 dimensions:'2.7 × 1.0 × 1.3 m',
 weight:'~390 kg',
 space_requirements:'Sheltered parking plus implement storage space',
 installation_requirements:'No fixed installation; hitch, PTO and tyre checks before field work',
 operator_requirements:'One trained operator; basic diesel-engine handling',
 raw_material_requirements:'Diesel fuel and engine oil',
 maintenance_information:'Daily oil and coolant checks; grease PTO and wheel hubs weekly; seasonal injector service',
 price_status:'quote_required',
 landed_price:null,
 availability_status:'imported_on_order',
 published:true,
 industry:'Agricultural processing',
 product_industries:[{industry:'Agricultural processing'}],
},{
 id:'aeed0003-0000-4000-8000-000000000003',
 category_id:'f05ecb8a-5a2e-4881-a9b2-8477be7042ab',
 categories:{name:'Agricultural equipment'},
 name:'ZEG-SP300 Solar Irrigation Pump Kit',
 slug:'zeg-sp300-solar-irrigation-pump',
 short_description:'Solar-powered borehole and surface pump kit with array and controller.',
 description:'Complete solar pumping kit for horticulture and smallholder irrigation. Submersible or surface configuration with MPPT controller and mounting frame.',
 image_url:null,
 capacity_text:'Up to 3,000 litres per hour in full sun',
 power_requirements:'1.5 kW solar array with MPPT controller',
 phase:null,
 voltage:null,
 dimensions:'Pump 0.4 × 0.3 × 0.6 m; array footprint approx. 8 m²',
 weight:'~85 kg kit',
 space_requirements:'8–10 m² unshaded mounting area near the water source',
 installation_requirements:'Array on fixed frame facing north; borehole or surface suction line; optional storage tank',
 operator_requirements:'No dedicated operator; check flow daily',
 raw_material_requirements:'None — solar powered',
 maintenance_information:'Clean panels weekly; inspect filters and fittings monthly',
 price_status:'quote_required',
 landed_price:null,
 availability_status:'imported_on_order',
 published:true,
 industry:'Agricultural processing',
 product_industries:[{industry:'Agricultural processing'}],
}];

export function withSeeds(rows:any[]|null|undefined,categoryId?:string){
 const list=rows||[];
 const seen=new Set(list.map(r=>r.slug));
 return [...list,...seedProducts.filter(s=>(!categoryId||s.category_id===categoryId)&&!seen.has(s.slug))];
}

export function findSeed(slug:string|undefined){
 return seedProducts.find(s=>s.slug===slug);
}
